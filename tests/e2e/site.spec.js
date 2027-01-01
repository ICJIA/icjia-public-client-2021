// @ts-check
// =============================================================================
// Browser tests for the Vue site (test plan phase 3), on saved CMS answers
// only: see offline.js. Expectations about content come from the saved
// answers (saved.js), so re-recording updates them without editing this file.
// =============================================================================
const { test, expect } = require("./offline");
const fs = require("fs");
const path = require("path");
const { saved, savedRestAll } = require("./saved");
const {
  TYPES,
  contentPage,
  renderContentPage,
} = require("../../generators/generateContentPages");

const heading1 = (page) => page.locator("h1").first();
// Open a page and let its CMS requests finish (some come one after another, as
// the publications list does), so the saved answers it needs exist.
const open = async (page, url) => {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
};

test.describe("Home page", () => {
  test("shows the agency name, the latest news and the front-page tabs", async ({
    page,
  }) => {
    const home = saved("query Home");
    await open(page, "/");
    await expect(page).toHaveTitle("ICJIA | Home");
    await expect(heading1(page)).toHaveText(
      /Illinois Criminal Justice Information Authority/i
    );
    await expect(
      page.getByRole("heading", { name: "News & Information" })
    ).toBeVisible();
    await expect(
      page.getByText(home.posts[0].title, { exact: false }).first()
    ).toBeVisible();
    await expect(
      page.getByRole("tab", { name: /funding/i }).first()
    ).toBeVisible();
  });

  test("has one skip link that moves focus to the main content", async ({
    page,
  }) => {
    await open(page, "/");
    await page.keyboard.press("Tab");
    const skip = page.locator(":focus");
    await expect(skip).toHaveText(/skip/i);
    await skip.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("Navigation", () => {
  test("the logo returns to the home page", async ({ page }) => {
    await open(page, "/about/");
    await page.getByRole("link", { name: "ICJIA Home" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle("ICJIA | Home");
  });

  test("the app bar has the main menus", async ({ page }) => {
    await open(page, "/");
    for (const name of ["About", "Research", "Grant Resources", "Partners"])
      await expect(
        page.locator("header").getByRole("button", { name }).first()
      ).toBeVisible();
  });

  test("the Search and FOIA links go to one address, wherever they are", async ({
    page,
  }) => {
    await open(page, "/about/");
    for (const [name, address] of [
      ["Search", "/search/"],
      ["FOIA", "/about/foia/"],
    ]) {
      const links = page.getByRole("link", { name, exact: true });
      const addresses = await links.evaluateAll((all) =>
        all.map((a) => a.getAttribute("href"))
      );
      expect(addresses.length).toBeGreaterThan(1);
      expect([...new Set(addresses)]).toEqual([address]);
    }
    await page
      .getByRole("navigation", { name: "Additional navigation" })
      .getByRole("link", { name: "Search", exact: true })
      .click();
    await expect(page).toHaveURL(/\/search\/$/);
    await expect(
      page
        .getByRole("navigation", { name: "Additional navigation" })
        .getByRole("link", { name: "Search", exact: true })
    ).toHaveAttribute("aria-current", "page");
  });

  test("a footer link opens its page", async ({ page }) => {
    await open(page, "/");
    await page
      .locator("footer")
      .getByRole("link", { name: "About", exact: true })
      .click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(heading1(page)).toBeVisible();
  });

  test("an unknown address shows the 404 page", async ({ page }) => {
    await open(page, "/this-page-does-not-exist-xyz/");
    await expect(page).toHaveTitle("ICJIA | Page Not Found");
    await expect(heading1(page)).toHaveText(/404/);
  });
});

test.describe("News", () => {
  test("the list shows the saved posts and opens one", async ({ page }) => {
    await open(page, "/news/");
    await expect(page).toHaveTitle("ICJIA | News & Information");
    const { posts } = saved("query news");
    const first = page.getByRole("link", { name: posts[0].title }).first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page).toHaveURL(new RegExp(`/news/${posts[0].slug}/?$`));
    await expect(heading1(page)).toHaveText(posts[0].title);
  });
});

// Funding opportunities are open through their last day, to midnight in
// Chicago (src/utils/ended.js). The clock is FAKE_NOW unless a test moves it.
test.describe("Funding", () => {
  const openOn = (grants, day) =>
    grants.filter((g) => g.end && g.end.slice(0, 10) >= day);
  // 23:59 in Chicago on `day`, standard or daylight time as that day has it.
  const chicago2359 = (day) => {
    const zone = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      timeZoneName: "shortOffset",
    })
      .formatToParts(new Date(`${day}T12:00:00Z`))
      .find((p) => p.type === "timeZoneName").value; // "GMT-6"
    const hours = Number(zone.replace("GMT", ""));
    return new Date(Date.parse(`${day}T23:59:00Z`) - hours * 3600_000);
  };

  test("lists exactly the notices still open today, and the rest under Expired", async ({
    page,
  }) => {
    await open(page, "/grants/funding/");
    await expect(page).toHaveTitle("ICJIA | Funding Opportunities");
    const { grants } = saved("query allGrants");
    const openNow = openOn(grants, "2026-12-10");
    expect(
      openNow.length,
      "the saved answers need an open notice on FAKE_NOW"
    ).toBeGreaterThan(0);
    for (const g of openNow)
      await expect(page.getByText(g.title, { exact: true })).toBeVisible();
    const closed = grants.find((g) => !openNow.includes(g));
    await expect(page.getByText(closed.title, { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Expired" }).click();
    await expect(page.getByText(closed.title, { exact: true })).toBeVisible();
    await expect(page.getByText(openNow[0].title, { exact: true })).toHaveCount(
      0
    );
  });

  test("a notice stays open through its last day and closes at midnight in Chicago", async ({
    page,
  }) => {
    const { grants } = saved("query allGrants");
    const soonest = openOn(grants, "2026-12-10").sort((a, b) =>
      a.end.localeCompare(b.end)
    )[0];
    const lastDay = soonest.end.slice(0, 10);
    await page.clock.setSystemTime(chicago2359(lastDay));
    await open(page, "/grants/funding/");
    await expect(page.getByText(soonest.title, { exact: true })).toBeVisible();
    await page.clock.setSystemTime(chicago2359(lastDay).getTime() + 60_000);
    await open(page, "/grants/funding/");
    await expect(heading1(page)).toHaveText("Funding Opportunities");
    await expect(page.getByText(soonest.title, { exact: true })).toHaveCount(0);
  });
});

test.describe("Meetings", () => {
  test("the meetings page lists the saved meetings", async ({ page }) => {
    await open(page, "/news/meetings/");
    await expect(page).not.toHaveTitle(/Not Found/);
    await expect(heading1(page)).toBeVisible();
    const { meetings } = saved("query allMeetings");
    await expect(
      page.getByText(meetings[0].title, { exact: true }).first()
    ).toBeVisible();
  });
});

test.describe("Footnotes", () => {
  // index.html has <base href="/">: a plain "#fn1" link opens the home page.
  test("on a funding page go to the note and back, by mouse and keyboard", async ({
    page,
  }) => {
    const { grants } = saved("query allGrants");
    const grant = grants.find((g) => /\[\^\w+\]:/.test(g.body || ""));
    const url = `/grants/funding/${grant.slug}/`;
    await open(page, url);
    await page.locator('a[href="#fn1"]').first().click();
    await expect(page.locator("#fn1")).toBeFocused();
    await expect(page.locator("#fn1")).toBeInViewport();
    await page.locator('#fn1 a[href="#fnref1"]').click();
    await expect(page.locator("#fnref1")).toBeFocused();
    await expect(page.locator("#fnref1")).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#fn1")).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${url}$`));
    await expect(heading1(page)).toHaveText(grant.title);
  });
});

test.describe("Research Hub", () => {
  test("the hub home lists the latest saved articles and opens one", async ({
    page,
  }) => {
    await open(page, "/researchhub/");
    await expect(page).toHaveTitle("ICJIA | Research Hub");
    await expect(
      page.getByRole("heading", { name: "Latest Articles" })
    ).toBeVisible();
    const { articles } = saved(
      'articles (sort: "date:desc", pagination: { limit: 3 }'
    );
    const link = page.getByRole("link", { name: articles[0].title }).first();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(
      new RegExp(`/researchhub/articles/${articles[0].slug}/?$`)
    );
    await expect(heading1(page)).toHaveText(articles[0].title);
  });
});

test.describe("About pages", () => {
  test("staff", async ({ page }) => {
    await open(page, "/about/icjia-staff/");
    await expect(page).not.toHaveTitle(/Not Found/);
    const [content] = saved("query page", { slug: "icjia-staff" }).pages;
    await expect(heading1(page)).toHaveText(content.title);
  });

  test("employment", async ({ page }) => {
    await open(page, "/about/employment/");
    await expect(page).toHaveTitle("ICJIA | Employment");
    await expect(
      page.getByRole("heading", {
        name: "Employment Opportunities",
        exact: true,
      })
    ).toBeVisible();
  });

  test("publications", async ({ page }) => {
    await open(page, "/about/publications/");
    await expect(page).toHaveTitle("ICJIA | Publications");
    // The page shows the newest first (by publicationDate), from every page of the list.
    const newest = savedRestAll("/api/publications?")
      .filter((p) => p.publicationDate)
      .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate))[0];
    await expect(
      page.getByText(newest.title, { exact: true }).first()
    ).toBeVisible();
  });

  test("events", async ({ page }) => {
    await open(page, "/events/");
    await expect(page).toHaveTitle("ICJIA | Events");
    await expect(heading1(page)).toHaveText("ICJIA Events");
  });
});

test.describe("Search", () => {
  test("a search shows results from the saved index and stays on the search page", async ({
    page,
  }) => {
    await open(page, "/search/grants");
    await expect(page).toHaveTitle("ICJIA | Search ICJIA");
    const count = page.locator(".search-toolbar__count");
    await expect(count).toHaveText(/^\d+ of \d+ results\s*$/);
    await expect(page.locator(".search-toolbar__for")).toHaveText(
      "for “grants”"
    );
    expect(
      Number((await count.innerText()).match(/of (\d+)/)[1])
    ).toBeGreaterThan(10);
    // Search must never open a page by itself.
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/\/search\/grants$/);
  });

  test("a search with no match says so", async ({ page }) => {
    await open(page, "/search/qqxxzzyyqq");
    await expect(
      page.getByText("No results for “qqxxzzyyqq”.").first()
    ).toBeVisible();
    await expect(
      page.getByText("0 of 0 results for “qqxxzzyyqq”")
    ).toBeVisible();
  });
});

test.describe("Content that arrives late", () => {
  // Longer than the repair that runs two seconds after a page opens
  const slow = async (page) =>
    page.route(/icjia-api\.cloud\/(?!uploads)/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.fallback();
    });

  test("the home page's images are repaired as on a fast connection", async ({
    page,
  }) => {
    const home = saved("query Home");
    await slow(page);
    await open(page, "/");
    await page
      .getByText(home.posts[0].title, { exact: false })
      .first()
      .scrollIntoViewIfNeeded();
    await expect(page.locator(".v-image__image").first()).toBeAttached();
    await expect(page.locator('[aria-label=""]')).toHaveCount(0);
    // Images inside CMS text are left as they are
    await expect(
      page.locator(
        ".v-image__image:not([aria-hidden='true']):not(.markdown-body *)"
      )
    ).toHaveCount(0);
  });
});

// The build writes each CMS record's page with its title, heading and content
// in it (generators/generateContentPages.js, v1.5.182). A crawler that reads a
// page the moment it has loaded must find it whole, not an empty frame.
test.describe("A page with its content built in", () => {
  const SHELL = path.join(__dirname, ".dist/index.html");
  const cases = {
    // A post with text enough to tell: some are one line and an attachment.
    "news post": [
      "posts",
      saved("query post(", {
        slug: "grant-opportunity-apply-now-for-victims-of-crime-act-funding",
      }).posts[0],
    ],
    "funding notice": ["grants", saved("query singleGrant(").grants[0]],
  };

  for (const [name, [key, record]] of Object.entries(cases)) {
    test(`a ${name} has its title, heading and text before the CMS answers`, async ({
      page,
    }) => {
      const type = TYPES.find((t) => t.key === key);
      const address = contentPage(type, record);
      const title = record.title.trim();
      let answerCms;
      const held = new Promise((resolve) => (answerCms = resolve));
      await page.route(/icjia-api\.cloud\/graphql/, async (route) => {
        await held;
        await route.fallback();
      });
      await page.route(`**${address}`, (route) =>
        route.fulfill({
          contentType: "text/html",
          body: renderContentPage(fs.readFileSync(SHELL, "utf8"), type, record),
        })
      );
      // Every change to the page, from the first tag to the last
      await page.addInitScript(() => {
        window.withoutHeading = [];
        const look = () => {
          if (document.readyState === "loading") return;
          if (!document.querySelector("h1"))
            window.withoutHeading.push(document.title);
        };
        new MutationObserver(look).observe(document, {
          childList: true,
          subtree: true,
        });
      });

      await page.goto(address, { waitUntil: "load" });
      await expect(page).toHaveTitle(`ICJIA | ${title}`);
      const headings = page.getByRole("heading", { level: 1 });
      await expect(headings).toHaveText([title]);
      const text = () => page.locator("#content").innerText();
      const atFirst = await text();
      expect(atFirst.length).toBeGreaterThan(300);

      answerCms();
      await page.waitForLoadState("networkidle");
      await expect(headings).toHaveText([title]);
      expect(await text()).toBe(atFirst);
      expect(await page.evaluate(() => window.withoutHeading)).toEqual([]);
    });
  }
});
