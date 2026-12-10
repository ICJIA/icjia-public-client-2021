/* eslint-env mocha */
// =============================================================================
// Content pipeline golden tests (test plan phase 2)
//
// Real CMS records, saved once by tests/unit/fixtures/cms/capture.mjs, go
// through the same renderers the site and the feeds use, and the HTML must
// match the saved golden copy exactly. A library bump or a pipeline change that
// alters what readers see (the v1.5.154 linkify full-stop slip, for example)
// fails here instead of being found by a manual prod-vs-local diff.
//
// Attributes are sorted before comparing: DOMPurify 3 keeps source order, and
// order is not something a reader can see.
//
// After an intended change:  UPDATE_GOLDEN=1 npm run tests
// then read `git diff tests/unit/fixtures/cms/golden` before committing.
// The tests never reach the CMS.
// =============================================================================
import { expect } from "chai";
import fs from "fs";
import path from "path";
import { renderToHtml as renderSite } from "@/services/Markdown";
import { renderToHtml as renderFeed } from "../../generators/utils/Markdown.mjs";

const CMS = path.resolve(process.cwd(), "tests/unit/fixtures/cms");
// global.process: the tests' webpack build replaces a bare `process.env`.
const UPDATE = global.process.env.UPDATE_GOLDEN === "1";

const load = (name) =>
  JSON.parse(fs.readFileSync(path.join(CMS, `${name}.json`), "utf8"));

const sortAttributes = (el) => {
  const attrs = Array.from(el.attributes)
    .map((a) => [a.name, a.value])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  attrs.forEach(([name]) => el.removeAttribute(name));
  attrs.forEach(([name, value]) => el.setAttribute(name, value));
  Array.from(el.children).forEach(sortAttributes);
};

const normalise = (html) => {
  const doc = new DOMParser().parseFromString(
    `<body>${html}</body>`,
    "text/html"
  );
  Array.from(doc.body.children).forEach(sortAttributes);
  // contentSanitizer numbers tables with a counter that runs for the whole
  // session (cmstbl1, cmstbl2, …), so the number depends on what rendered
  // before. Renumber per document, in order of first appearance.
  const seen = new Map();
  return (
    doc.body.innerHTML.trim().replace(/cmstbl(\d+)/g, (m, n) => {
      if (!seen.has(n)) seen.set(n, seen.size + 1);
      return `cmstbl${seen.get(n)}`;
    }) + "\n"
  );
};

const checkGolden = (kind, name, slug, html) => {
  const file = path.join(CMS, "golden", kind, `${name}--${slug}.html`);
  const actual = normalise(html);
  if (UPDATE || !fs.existsSync(file)) {
    if (!UPDATE) throw new Error(`no golden file ${file}: run UPDATE_GOLDEN=1`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, actual);
    return;
  }
  expect(actual, `${kind}/${name}--${slug}`).to.equal(
    fs.readFileSync(file, "utf8")
  );
};

// What ArticlesSingle.vue does before rendering a Hub article.
const withImages = (record) =>
  record.images && record.images.length
    ? `${record.markdown}${record.images
        .map((i) => `\n\n[${i.title}]: ${i.src}`)
        .join("\n")}`
    : record.markdown;

const SITE = [
  "posts",
  "grants",
  "meetings",
  "biographies",
  "pages",
  "units",
  "articles",
];
// The collections the RSS generators render with generators/utils/Markdown.mjs.
const FEED = ["posts", "grants", "meetings"];

describe("Content golden — site renderer (src/services/Markdown.js)", () => {
  SITE.forEach((name) => {
    load(name).forEach((record) => {
      it(`${name}: ${record.slug}`, () => {
        const md = name === "articles" ? withImages(record) : record.markdown;
        checkGolden("site", name, record.slug, renderSite(md));
      });
    });
  });
});

describe("Content golden — feed renderer (generators/utils/Markdown.mjs)", () => {
  FEED.forEach((name) => {
    load(name).forEach((record) => {
      it(`${name}: ${record.slug}`, () => {
        checkGolden("feed", name, record.slug, renderFeed(record.markdown));
      });
    });
  });
});

describe("Content golden — fixtures", () => {
  it("cover the cases they were picked for", () => {
    const all = SITE.flatMap(load).map((r) => r.markdown);
    const has = (re) => all.some((m) => re.test(m));
    expect(has(/\[\^/), "footnotes").to.equal(true);
    expect(has(/<table/i), "HTML tables").to.equal(true);
    expect(has(/\n\s*\|.*\|/), "pipe tables").to.equal(true);
    expect(has(/<iframe/i), "iframes").to.equal(true);
    expect(has(/<\/u>/), "underlined links").to.equal(true);
    // The v1.5.154 case: a bare address, a full stop, then a tag.
    expect(has(/https?:\/\/\S+\.<\/u>/), "URL.</u>").to.equal(true);
  });

  it("hold no live inline pictures (base64 is swapped for a stand-in)", () => {
    load("articles").forEach((r) =>
      (r.images || []).forEach((i) =>
        expect(i.src.length, r.slug).to.be.below(200)
      )
    );
  });
});
