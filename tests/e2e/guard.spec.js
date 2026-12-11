// @ts-check
// The guard in offline.js is what keeps the CMS out of the browser tests:
// these prove it holds. Each test empties `cmsMisses` itself after checking
// it, because a non-empty list fails the test.
const { test, expect, FAKE_NOW, RECORD } = require("./offline");

test.describe("offline guard", () => {
  // Recording would send the trap requests to the real CMS and save them.
  test.skip(RECORD, "not run while recording");

  test("a CMS request with no saved answer is refused and fails the test", async ({
    page,
    cmsMisses,
  }) => {
    await page.goto("/this-page-does-not-exist-xyz/");
    const status = await page.evaluate(() =>
      fetch("https://agency.icjia-api.cloud/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "{ trapNeverSaved { id } }" }),
      }).then((r) => r.status)
    );
    expect(status).toBe(503);
    expect(cmsMisses).toEqual([expect.stringContaining("trapNeverSaved")]);
    cmsMisses.length = 0;
  });

  test("the Research Hub CMS is guarded too", async ({ page, cmsMisses }) => {
    await page.goto("/this-page-does-not-exist-xyz/");
    await page.evaluate(() =>
      fetch("https://researchhub.icjia-api.cloud/articles?trap=1").catch(
        () => 0
      )
    );
    expect(cmsMisses).toEqual([
      expect.stringContaining("researchhub.icjia-api.cloud/articles?trap=1"),
    ]);
    cmsMisses.length = 0;
  });

  test("files the build makes from the CMS are not read from the build folder", async ({
    page,
    cmsMisses,
  }) => {
    await page.goto("/this-page-does-not-exist-xyz/");
    const status = await page.evaluate(() =>
      fetch("/news-rss2.xml").then((r) => r.status)
    );
    expect(status).toBe(404);
    expect(cmsMisses).toEqual([expect.stringContaining("/news-rss2.xml")]);
    cmsMisses.length = 0;
  });

  test("every other outside host is blocked", async ({ page }) => {
    await page.goto("/this-page-does-not-exist-xyz/");
    const result = await page.evaluate(() =>
      fetch("https://example.com/").then(
        () => "reached",
        () => "blocked"
      )
    );
    expect(result).toBe("blocked");
  });

  test("the clock starts at FAKE_NOW", async ({ page }) => {
    await page.goto("/this-page-does-not-exist-xyz/");
    const now = await page.evaluate(() => Date.now());
    expect(now - new Date(FAKE_NOW).getTime()).toBeGreaterThanOrEqual(0);
    expect(now - new Date(FAKE_NOW).getTime()).toBeLessThan(60_000);
  });
});
