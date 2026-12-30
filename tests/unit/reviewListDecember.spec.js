/* eslint-env mocha */
// Four repairs from the list of questions of the full scan of December 29, 2026.
import { expect } from "chai";
import { readFileSync } from "fs";
import { resolve } from "path";
import { withoutCopies } from "@/components/StaticSearch.vue";
import contextMenus from "@/config/contextMenus.json";

const source = (file) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("related items that share a title (WCAG 2.4.4)", () => {
  // A report is often an article, a publication and a news item at once.
  const card = source("src/components/SearchCardAlt.vue");
  it("say in the link when the publication came out", () => {
    const block = card
      .split("item.contentType === 'publication'")[1]
      .split("</router-link>")[0];
    expect(block).to.include(
      "(publication, {{ item.publicationDate | format }})"
    );
  });
  it("are listed once when the records are copies", () => {
    const one = { contentType: "funding", title: "A", start: "1", end: "2" };
    const list = [
      { item: { ...one, fullPath: "/a" } },
      { item: { ...one, fullPath: "/b" } },
      { item: { ...one, start: "3", fullPath: "/c" } },
    ];
    expect(withoutCopies(list).map((r) => r.item.fullPath)).to.deep.equal([
      "/a",
      "/c",
    ]);
  });
  [
    ["news", "news"],
    ["article", "article"],
  ].forEach(([type, words]) => {
    it(`say in the link that it opens the ${words}`, () => {
      const block = card
        .split(`item.contentType === '${type}'`)[1]
        .split("</router-link>")[0];
      expect(block).to.include(`<span class="sr-only"> (${words})</span>`);
    });
  });
});

describe("the Institutional Review Board's menu (WCAG 2.4.4)", () => {
  it("does not call its meetings what the site's menu calls all meetings", () => {
    const text = JSON.stringify(contextMenus);
    expect(text).to.include(
      '"label":"IRB Meetings","path":"/irb/irb-meetings/"'
    );
  });
});

describe("the tables of Rules, Regulations, Policies (WCAG 1.3.1)", () => {
  it("each have a row of column headers", () => {
    const page = source("src/views/Grants/RulesRegsPoliciesAll.vue");
    const tables = page.split("<v-simple-table").slice(1);
    expect(tables).to.have.lengthOf(3);
    tables.forEach((table) => {
      const head = table.split("<tbody>")[0];
      expect(head.match(/<th scope="col"/g)).to.have.lengthOf(2);
    });
  });
});

describe("a list laid out as a table (WCAG 1.4.10)", () => {
  it("wraps a long run of dots or letters", () => {
    const css = source("src/assets/app.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).to.match(
      /\.markdown-body table\[role="presentation"\][^{]*\{[^}]*overflow-wrap:\s*anywhere/
    );
  });
});
