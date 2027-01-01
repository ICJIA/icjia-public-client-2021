// =============================================================================
// Runs the site's generators without the CMS (test plan phase 2).
//
//   node --require ./tests/generators/offline.cjs generators/generateIndexHub.js
//
// Loaded before a generator, this file replaces axios's network layer, so the
// generators run unchanged, exactly as Netlify runs them, but every CMS answer
// comes from tests/generators/responses/. Two modes, set by environment:
//
//   CMS_REPLAY=1   (the tests) answer from the saved files. A request with no
//                  saved answer throws: nothing ever reaches the network, so
//                  editing the CMS cannot change or fail a test.
//   CMS_RECORD=1   (tests/generators/record.mjs only) ask the real CMS and
//                  save the answers, capped to CAP records per list, counts
//                  capped to match, and meeting passwords redacted.
//
// FAKE_NOW freezes the clock (Date and Date.now), so date-based output (feed
// dates, "ended" filters, copyright years) is the same on every run.
// =============================================================================
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { recordFrom } = require("../recordFrom.cjs");

const DIR = path.join(__dirname, "responses");
const CAP = 30;
const RECORD = process.env.CMS_RECORD === "1";
const REPLAY = process.env.CMS_REPLAY === "1";

if (process.env.FAKE_NOW) {
  const fixed = new Date(process.env.FAKE_NOW).getTime();
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [fixed]));
    }
    static now() {
      return fixed;
    }
  }
  global.Date = FakeDate;
}

const keyOf = (config) => {
  const url = axios.getUri ? axios.getUri(config) : config.url;
  const full = /^https?:/.test(url) ? url : `${config.baseURL || ""}${url}`;
  const body =
    typeof config.data === "string"
      ? config.data
      : JSON.stringify(config.data || "");
  return {
    full,
    file: crypto
      .createHash("sha256")
      .update(`${(config.method || "get").toUpperCase()} ${full}\n${body}`)
      .digest("hex")
      .slice(0, 16),
  };
};

const redact = (value) => {
  if (typeof value === "string")
    return value.replace(/(Password:\s*|password is\s+)[^\s)]+/gi, "$1REDACTED");
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, redact(v)])
    );
  return value;
};

// Lists the generators read: a REST answer is { data: [...], meta }; a GraphQL
// answer keeps its lists under data.<collection>. Nested lists (tags, files)
// are left whole. The total is capped to match.
const cap = (data) => {
  if (data && Array.isArray(data.data)) {
    const { pagination } = data.meta;
    const total = Math.min(pagination.total, CAP);
    return {
      data: data.data.slice(0, CAP),
      meta: { pagination: { ...pagination, total } },
    };
  }
  if (data && data.data && typeof data.data === "object") {
    const lists = {};
    for (const [k, v] of Object.entries(data.data))
      lists[k] = Array.isArray(v) ? v.slice(0, CAP) : v;
    return { ...data, data: lists };
  }
  return data;
};

// In replay, any other way out to the network throws too.
if (REPLAY) {
  const refuse = (what) => () => {
    throw new Error(`[offline] network use refused in the tests: ${what}`);
  };
  for (const mod of ["http", "https"]) {
    require(mod).request = refuse(`${mod}.request`);
    require(mod).get = refuse(`${mod}.get`);
  }
  global.fetch = refuse("fetch");
}

if (RECORD || REPLAY) {
  const realAdapter = axios.defaults.adapter;
  axios.defaults.adapter = async (config) => {
    const { full, file } = keyOf(config);
    const target = path.join(DIR, `${file}.json`);
    if (REPLAY) {
      if (!fs.existsSync(target))
        throw new Error(
          `[offline] no saved CMS answer for ${config.method} ${full}; ` +
            "record it with tests/generators/record.mjs"
        );
      const saved = JSON.parse(fs.readFileSync(target, "utf8"));
      return {
        data: saved.data,
        status: 200,
        statusText: "OK",
        headers: {},
        config,
        request: {},
      };
    }
    const res = await realAdapter({
      ...config,
      baseURL: undefined,
      url: recordFrom(full),
    });
    const data = redact(
      cap(typeof res.data === "string" ? JSON.parse(res.data) : res.data)
    );
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(
      target,
      JSON.stringify({ request: `${config.method} ${full}`, data }, null, 1) +
        "\n"
    );
    return { ...res, data };
  };
}
