// A long word in an article title, or a long address in its suggested citation,
// must wrap in a narrow window (WCAG 1.4.10): past the edge it is cut off.
import { expect } from "chai";
import { readFileSync } from "fs";
import { resolve } from "path";

const css = readFileSync(resolve(process.cwd(), "src/assets/hub.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selectors: m[1].split(",").map((s) => s.trim()),
  body: m[2],
}));

describe("long words on an article page", () => {
  ["#article-view .article-title", "#article-view .article-body h2", "#article-view .info-block"].forEach((selector) => {
    it(`wrap in ${selector}`, () => {
      const wraps = rules.filter((r) => r.selectors.includes(selector) && /overflow-wrap:\s*anywhere/.test(r.body));
      expect(wraps).to.have.lengthOf(1);
    });
  });
});
