/* eslint-env mocha */
/* global __non_webpack_require__ */
// =============================================================================
// The build's content generators, on saved CMS answers (test plan phase 2)
//
// The 16 generators the build runs ("generate:search" and "generate:feeds" in
// package.json: the public/api lists, the search index, the sitemap and the
// RSS/Atom/JSON feeds) run here unchanged, as separate Node processes, in a
// scratch folder. tests/generators/offline.cjs answers their CMS requests from
// tests/generators/responses/ and refuses any network use, and the clock is
// frozen, so editing the CMS can never change or fail these tests.
//
// Every file they write must match its golden copy in tests/generators/golden/.
// After an intended change:  UPDATE_GOLDEN=1 npm run tests
// To refresh the saved CMS answers (by hand only):  node tests/generators/record.mjs
// Read both diffs before committing.
// =============================================================================
import { expect } from "chai";
import fs from "fs";
import path from "path";

// Loaded at run time, not bundled: run.cjs starts child processes and needs
// its real location on disk.
const { runGenerators, outputs } = __non_webpack_require__(
  path.resolve(process.cwd(), "tests/generators/run.cjs")
);

const GOLDEN = path.resolve(process.cwd(), "tests/generators/golden");
// global.process: the tests' webpack build replaces a bare `process.env`.
const UPDATE = global.process.env.UPDATE_GOLDEN === "1";

const LISTS = [
  "biographies.json",
  "events.json",
  "grants.json",
  "hub.json",
  "jobs.json",
  "meetings.json",
  "pages.json",
  "posts.json",
  "publications.json",
  "units.json",
];

// The guarantee the rest rests on: in replay, nothing can reach the CMS.
describe("Offline replay refuses the network (trap)", function () {
  this.timeout(30000);
  const { execFileSync } = __non_webpack_require__("child_process");
  const offline = path.resolve(process.cwd(), "tests/generators/offline.cjs");
  const attempt = (code) => {
    try {
      execFileSync(process.execPath, ["--require", offline, "-e", code], {
        env: { PATH: global.process.env.PATH, CMS_REPLAY: "1" },
        stdio: "pipe",
        cwd: process.cwd(),
      });
      return "reached the network";
    } catch (err) {
      return String(err.stderr);
    }
  };

  it("an unsaved CMS request fails instead of going out", () => {
    expect(
      attempt(
        'require("axios").get("https://agency.icjia-api.cloud/posts?trap=1")' +
          ".then(() => process.exit(0), (e) => { console.error(e.message); process.exit(1); })"
      )
    ).to.include("[offline] no saved CMS answer");
  });

  it("https, http and fetch are refused outright", () => {
    expect(
      attempt('require("https").get("https://agency.icjia-api.cloud/")')
    ).to.include("network use refused");
    expect(attempt('require("http").get("http://example.com/")')).to.include(
      "network use refused"
    );
    expect(attempt('fetch("https://agency.icjia-api.cloud/")')).to.include(
      "network use refused"
    );
  });
});

describe("Generators on saved CMS answers", function () {
  this.timeout(120000);
  let dir;
  const read = (rel) => fs.readFileSync(path.join(dir, rel), "utf8");
  const list = (name) => JSON.parse(read(`public/api/${name}`));

  before(() => {
    dir = runGenerators("replay");
  });

  after(() => {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  describe("golden output", () => {
    it("writes the same set of files", () => {
      const written = outputs(dir);
      if (UPDATE) {
        fs.rmSync(GOLDEN, { recursive: true, force: true });
        written.forEach((rel) => {
          fs.mkdirSync(path.dirname(path.join(GOLDEN, rel)), {
            recursive: true,
          });
          fs.copyFileSync(path.join(dir, rel), path.join(GOLDEN, rel));
        });
      }
      const golden = [];
      const walk = (rel) =>
        fs
          .readdirSync(path.join(GOLDEN, rel), { withFileTypes: true })
          .forEach((e) =>
            e.isDirectory()
              ? walk(path.join(rel, e.name))
              : golden.push(path.join(rel, e.name))
          );
      walk("public");
      expect(written).to.deep.equal(golden.sort());
    });

    it("writes every file exactly as its golden copy", () => {
      const differ = outputs(dir).filter(
        (rel) =>
          !fs.existsSync(path.join(GOLDEN, rel)) ||
          read(rel) !== fs.readFileSync(path.join(GOLDEN, rel), "utf8")
      );
      expect(
        differ,
        "files that differ from tests/generators/golden"
      ).to.deep.equal([]);
    });
  });

  // Moved here from config.spec.js, which read public/api/*.json: files the
  // build downloads from the live CMS, so they could fail when the CMS changed.
  describe("API lists (public/api)", () => {
    LISTS.forEach((name) => {
      it(`${name}: a non-empty list whose entries are complete`, () => {
        const data = list(name);
        expect(data).to.be.an("array").that.is.not.empty;
        data.forEach((item) => {
          expect(item, item.slug).to.include.all.keys(
            "title",
            "slug",
            "contentType",
            "fullPath"
          );
          expect(item.fullPath, item.slug).to.match(/^\//);
          expect(item.contentType, item.slug).to.be.a("string");
        });
      });

      it(`${name}: no duplicate slugs`, () => {
        const slugs = list(name).map((d) => d.slug);
        expect(slugs.length).to.equal(new Set(slugs).size);
      });
    });

    it("pages.json covers the core site sections", () => {
      const paths = list("pages.json").map((p) => p.fullPath);
      [
        "/about/about-the-authority/",
        "/about/contact/",
        "/grants/funding/",
        "/researchhub/hub-home/",
      ].forEach((rp) => expect(paths).to.include(rp));
    });

    it("units.json has at least 5 organizational units", () => {
      expect(list("units.json").length).to.be.at.least(5);
    });

    it("publications.json has one entry per saved publication", () => {
      // config.spec checked "> 500" against the live CMS; 30 are saved here.
      expect(list("publications.json").length).to.equal(30);
    });
  });

  describe("search index and sitemap", () => {
    it("index every saved list record, and only those", () => {
      const index = JSON.parse(read("public/searchIndex.json"));
      const paths = new Set(index.map((r) => r.fullPath));
      [
        "posts.json",
        "grants.json",
        "meetings.json",
        "publications.json",
      ].forEach((name) =>
        list(name).forEach((r) =>
          expect(paths.has(r.fullPath), `${name} ${r.fullPath}`).to.equal(true)
        )
      );
      // Live data has thousands; anything near that means live files leaked in.
      expect(index.length).to.be.below(500);
    });

    it("the sitemap is XML with a <loc> per page", () => {
      const xml = read("public/sitemap.xml");
      expect(xml.startsWith("<?xml")).to.equal(true);
      expect((xml.match(/<loc>/g) || []).length).to.be.greaterThan(100);
    });

    // The home page has no search record, so the sitemap left it out until
    // v1.5.164: a sitemap audit of https://icjia.illinois.gov/ said "this page
    // is not listed".
    it("the sitemap lists the home page, once", () => {
      const home = /<loc>https:\/\/icjia\.illinois\.gov\/<\/loc>/g;
      expect((read("public/sitemap.xml").match(home) || []).length).to.equal(1);
    });
  });

  describe("feeds", () => {
    ["news", "funding", "meetings", "employment"].forEach((name) => {
      it(`${name}: RSS, Atom and JSON, each with items`, () => {
        expect(read(`public/${name}-rss2.xml`)).to.include("<item>");
        expect(read(`public/${name}-atom.xml`)).to.include("<entry>");
        expect(JSON.parse(read(`public/${name}-json1.json`)).items).to.not.be
          .empty;
      });
    });

    it("carry no meeting passwords (redacted when the answers were saved)", () => {
      const all = outputs(dir).map(read).join("\n");
      expect(all).to.not.match(/(Password:\s*|password is\s+)(?!REDACTED)[^\s)]/i);
    });
  });
});
