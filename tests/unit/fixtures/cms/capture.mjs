// =============================================================================
// Capture a fixed set of real CMS records for the content-pipeline tests.
//
//   node tests/unit/fixtures/cms/capture.mjs
//
// The tests never reach the CMS: they read the JSON files this script writes.
// Run it only when you mean to refresh the saved records, then regenerate the
// golden HTML (UPDATE_GOLDEN=1 npm run tests) and read the diff before
// committing it. Records are chosen by slug for what their markdown exercises
// (tables, footnotes, raw HTML, iframes, images, bare URLs, "URL.</u>" links).
// =============================================================================
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const AGENCY = "https://agency.icjia-api.cloud";
const HUB = "https://researchhub.icjia-api.cloud";
const here = path.dirname(fileURLToPath(import.meta.url));

// collection: [api, endpoint, markdown field, slugs]
const PICKS = {
  posts: [
    AGENCY,
    "posts",
    "body",
    [
      "pritzker-administration-awards-3-5-million-in-restore-reinvest-and-renew-program-grants-in-response-to-summer-violence", // {.attrs}
      "webinar-the-pandemic-s-impact-on-illinois-criminal-justice-and-victim-services", // image, bare URL
      "r3-nofo-deadline-extended", // headings, bare URL
      "pritzker-administration-announces-45-million-in-grants-available-through-restore-reinvest-renew-r3-funding-opportunity", // raw HTML
      "icjia-announces-4-5-million-in-grants-to-support-violence-prevention-in-communities-across-illinois", // pipe table
      "deadline-reminder-r3-applications-are-due-march-6", // </u>
      "join-our-volunteer-reviewer-pool",
    ],
  ],
  grants: [
    AGENCY,
    "grants",
    "body",
    [
      "2020-casa",
      "2019-ilheals", // raw HTML
      "adult-redeploy-illinois-implementation-grants", // footnotes
      "bullying-prevention-nofo-2118-0202", // footnotes + </u>
      "lead-entity-underserved-areas-and-victim-groups", // URL.</u>
      "cvipi-nofo-3380-041624", // URL.</u>
      "violent-crime-witness-protection-program-nofo-3118-0126-and-nofo-3118-0226",
      // "https://grants.illinois.gov/portal/.</u>": the v1.5.154 full-stop case
      "victims-of-crime-act-consolidated-victim-services-programs-legal-assistance-casa-and-trauma-recovery-centers-instructions-dec-7-2026",
    ],
  ],
  meetings: [
    AGENCY,
    "meetings",
    "body",
    [
      "institutional-review-board-september-5th-2025",
      "illinois-domestic-violence-fatality-review-committee-february-10-2026",
      "budget-committee-meeting-aug-19-2021",
    ],
  ],
  biographies: [AGENCY, "biographies", "bio", null], // first three by id
  pages: [
    AGENCY,
    "pages",
    "body",
    [
      "hub-overview",
      "irb-members-and-staff", // table
      "irb-policies-and-procedures", // iframe
      "funded-programs-map", // iframe
      "i2i", // image, {.attrs}
      "training",
      "contact",
    ],
  ],
  units: [AGENCY, "units", "body", null],
  articles: [
    HUB,
    "articles",
    "markdown",
    [
      "evaluation-of-youth-summer-job-program-suggests-targeting-at-risk-youth", // footnotes, images
      "the-impact-of-employment-restriction-laws-on-illinois-convicted-felons", // pipe + HTML tables
      "intensive-supervision-probation-with-services", // HTML tables
      "illinois-firearm-prohibitors-and-records-improvement-task-force-2024-report", // </u>
      "demystifying-program-evaluation-in-criminal-justice-a-guide-for-practitioners", // bare URLs
    ],
  ],
};

// Meeting notices carry Webex passwords. They are public on the site, but
// secret scanners flag them, and the tests do not need them.
const redact = (text) =>
  text && text.replace(/(Password:\s*|password is\s+)[^\s)]+/gi, "$1REDACTED");

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

for (const [name, [api, endpoint, field, slugs]] of Object.entries(PICKS)) {
  const records = slugs
    ? await Promise.all(
        slugs.map(async (slug) => {
          const [r] = await getJson(
            `${api}/${endpoint}?slug=${encodeURIComponent(slug)}`
          );
          if (!r) throw new Error(`${endpoint}: no record "${slug}"`);
          return r;
        })
      )
    : await getJson(`${api}/${endpoint}?_sort=id:asc&_limit=3`);
  const saved = records.map((r) => ({
    slug: r.slug,
    title: r.title || r.fullName || null,
    summary: redact(r.summary ?? null),
    markdown: redact(r[field] || ""),
    ...(name === "articles"
      ? {
          // The pictures are inline base64 (hundreds of KB). The pipeline only
          // writes them out as link definitions, so a short stand-in will do.
          images: (r.images || []).map(({ title, src }, i) => ({
            title,
            src: src.startsWith("data:")
              ? `data:image/png;base64,FIXTURE${i}`
              : src,
          })),
        }
      : {}),
  }));
  fs.writeFileSync(
    path.join(here, `${name}.json`),
    JSON.stringify(saved, null, 2) + "\n"
  );
  console.log(`${name}: ${saved.length} records`);
}
