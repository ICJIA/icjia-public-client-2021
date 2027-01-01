// =============================================================================
// Every browser test uses this `test` (not @playwright/test's directly). It
// cuts the page off from the live CMS, so editing the CMS cannot change or
// fail a test (test plan phase 3, Vue site).
//
//  * CMS requests (agency / researchhub .icjia-api.cloud) are answered from
//    tests/e2e/responses/<hash>.json. A request with no saved answer gets a
//    503 and FAILS the test, naming the request. CMS pictures (/uploads/) get
//    a 1-pixel placeholder.
//  * Files the build generates from the CMS (public/api, searchIndex.json,
//    sitemap, feeds, Hub pictures) are not used from the build folder:
//    searchIndex.json comes from the phase 2 golden copy (itself made from
//    saved answers), pictures get the placeholder, the rest fail the test.
//  * Every other outside host (fonts, analytics, embeds) is blocked.
//  * The clock starts at FAKE_NOW, so "open", "ended" and "upcoming" do not
//    move with the calendar.
//
// CMS_RECORD=1 (`npm run e2e:record` only, by hand) asks the real CMS for each
// request with no saved answer and saves it whole (the pages need real lists:
// which notices are open depends on all of them), with meeting passwords
// redacted and pictures stored inside the text replaced by the placeholder.
// =============================================================================
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const base = require("@playwright/test");
const { recordFrom } = require("../recordFrom.cjs");

const FAKE_NOW = "2026-12-10T18:00:00Z";
const DIR = path.join(__dirname, "responses");
const SEARCH_INDEX = path.join(
  __dirname,
  "../generators/golden/public/searchIndex.json"
);
const RECORD = process.env.CMS_RECORD === "1";
const CMS = /^https:\/\/(agency|researchhub)\.icjia-api\.cloud\//;
// Built from the CMS by the generators (gitignored in public/).
const GENERATED =
  /^\/(api\/|images\/|searchIndex\.json$|sitemap\.xml$|(news|funding|meetings|employment)-(rss2\.xml|atom\.xml|json1\.json)$)/;
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

// The clock starts at FAKE_NOW and then runs, so a timestamp the page sends
// (the home page's `now`) differs by milliseconds: it does not count.
const keyOf = (request) =>
  crypto
    .createHash("sha256")
    .update(
      `${request.method()} ${request.url()}\n${(
        request.postData() || ""
      ).replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, "<time>")}`
    )
    .digest("hex")
    .slice(0, 16);

// Meeting passwords out; pictures stored inside the CMS text (base64, several
// MB on the Hub) become the 1-pixel placeholder.
const redact = (value) => {
  if (typeof value === "string")
    return value
      .replace(/(Password:\s*|password is\s+)[^\s)]+/gi, "$1REDACTED")
      .replace(
        /data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+/gi,
        `data:image/png;base64,${PIXEL.toString("base64")}`
      );
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, redact(v)])
    );
  return value;
};

async function answerCms(route, misses) {
  const request = route.request();
  const url = new URL(request.url());
  if (url.pathname.startsWith("/uploads/"))
    return route.fulfill({
      status: 200,
      contentType: "image/png",
      body: PIXEL,
    });
  if (request.method() === "OPTIONS")
    return route.fulfill({ status: 204, headers: cors() });
  const file = path.join(DIR, `${keyOf(request)}.json`);
  if (fs.existsSync(file)) {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors(),
      body: JSON.stringify(saved.data),
    });
  }
  const what = `${request.method()} ${request.url()}${
    request.postData() ? ` ${request.postData().slice(0, 300)}` : ""
  }`;
  if (!RECORD) {
    misses.push(`no saved CMS answer: ${what}`);
    return route.fulfill({ status: 503, headers: cors(), body: "offline" });
  }
  let data;
  try {
    data = redact(await (await route.fetch({ url: recordFrom(request.url()) })).json());
  } catch (e) {
    console.error(`[record] ${request.url()}: ${e.message}`);
    return route.abort().catch(() => {}); // e.g. the test ended first
  }
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        request: `${request.method()} ${request.url()}`,
        body: request.postData() || undefined,
        data,
      },
      null,
      1
    ) + "\n"
  );
  return route
    .fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors(),
      body: JSON.stringify(data),
    })
    .catch(() => {});
}

const cors = () => ({
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
});

async function route(route, misses, origin) {
  const request = route.request();
  const url = new URL(request.url());
  if (CMS.test(request.url())) return answerCms(route, misses);
  if (url.origin === origin) {
    if (url.pathname === "/searchIndex.json")
      return route.fulfill({
        path: SEARCH_INDEX,
        contentType: "application/json",
      });
    if (url.pathname.startsWith("/images/"))
      return route.fulfill({
        status: 200,
        contentType: "image/png",
        body: PIXEL,
      });
    if (GENERATED.test(url.pathname)) {
      misses.push(`CMS-built file read from the build folder: ${url.pathname}`);
      return route.fulfill({ status: 404, body: "offline" });
    }
    return route.continue();
  }
  if (url.protocol === "data:" || url.protocol === "blob:")
    return route.continue();
  return route.abort("blockedbyclient");
}

exports.FAKE_NOW = FAKE_NOW;
exports.RECORD = RECORD;
exports.expect = base.expect;
exports.test = base.test.extend({
  // Requests the tests could not answer offline; empty at the end of every test.
  cmsMisses: [
    async ({ page, baseURL }, use) => {
      const misses = [];
      const pending = new Set();
      await page.clock.install({ time: new Date(FAKE_NOW) });
      await page.route("**/*", (r) => {
        const p = route(r, misses, new URL(baseURL).origin);
        pending.add(p);
        return p.finally(() => pending.delete(p));
      });
      await use(misses);
      // Recording: let answers still on their way be saved before the page closes.
      while (RECORD && pending.size) await Promise.allSettled([...pending]);
      base
        .expect(misses, "the page asked for something the tests have not saved")
        .toEqual([]);
    },
    { auto: true },
  ],
});
