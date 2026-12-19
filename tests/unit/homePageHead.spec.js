/* eslint-env mocha */
// =============================================================================
// The head of public/index.html (the shell every page starts from) and
// public/robots.txt, as an audit of https://icjia.illinois.gov/ reads them
// =============================================================================
// A MetaPeek audit of the home page (December 2026) found three things here:
// the preview image was 600×347, half the 1200×630 that Facebook, LinkedIn and
// X ask for; the WebSite markup had a modified date and no published date; and
// robots.txt did not name the sitemap. (The fourth, the home page missing from
// the sitemap, is tested in generators.spec.js.)
// =============================================================================
import { expect } from "chai";
import fs from "fs";
import path from "path";

const read = (file) => fs.readFileSync(path.resolve(process.cwd(), file));
const html = read("public/index.html").toString();
const IMAGE = "icjia-social-1200x630.png";

describe("Home page head", () => {
  it("uses the 1200×630 preview image for og:image and twitter:image", () => {
    const url = `https://icjia.illinois.gov/${IMAGE}`;
    expect(html).to.match(
      new RegExp(`property="og:image"\\s+content="${url}"`)
    );
    expect(html).to.match(
      new RegExp(`name="twitter:image"\\s+content="${url}"`)
    );
  });

  it("ships that image, and it is a 1200×630 PNG", () => {
    const png = read(`public/${IMAGE}`);
    expect(png.toString("latin1", 1, 4)).to.equal("PNG");
    // IHDR: width and height are the two 4-byte integers at offset 16.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).to.deep.equal([
      1200, 630,
    ]);
  });

  it("gives the WebSite markup both a published and a modified date", () => {
    const json = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    expect(json, "JSON-LD block").to.not.equal(null);
    const data = JSON.parse(json[1]);
    expect(data["@type"]).to.equal("WebSite");
    expect(data.datePublished).to.match(/^\d{4}-\d{2}-\d{2}$/);
    expect(data.dateModified).to.match(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("robots.txt", () => {
  it("names the sitemap", () => {
    expect(read("public/robots.txt").toString()).to.match(
      /^Sitemap: https:\/\/icjia\.illinois\.gov\/sitemap\.xml$/m
    );
  });
});
