/* A page of its own for every CMS record, and for every list of them.
 *
 * Every CMS address used to serve the same index.html: no title, heading or
 * content until the CMS answered. People saw a loading picture; a crawler that
 * reads the page as soon as the browser calls it loaded saw an empty page
 * (Siteimprove, December 2026: 1,254 pages "missing headings").
 *
 * After the build, this asks the CMS the question each kind of page asks, for
 * all its records at once, and writes dist/<path>/index.html for each: the app
 * shell with that page's title, heading and head tags, and the CMS's answer in
 * a <script data-cms-answer> block. The app draws the page from that answer at
 * once (src/mixins/apollo-shim.js), asks the CMS as before, and redraws only if
 * the answer has changed, so an edit in the CMS still shows without a build.
 *
 * Runs from "postbuild" (package.json), after generatePageShells: a hand-built
 * page keeps its own head tags. It throws, which stops the build and leaves the
 * published site as it was, when the CMS does not answer or the shell has
 * changed shape.
 */
const fs = require("fs");
const path = require("path");
const { createApiClient } = require("./apiClient");
const { renderShell } = require("./generatePageShells");
const { pagePath } = require("./movedPages");
const { RETIRED } = require("./retiredPages");
const manualPages = require("./manualPages");

const AT_ONCE = 250;
const under = (folder) => (record) => `${folder}${record.slug}/`;

// `key` is the CMS's name for the records; `query` is the constant the page's
// view asks with, in src/graphql/<file>.js.
const TYPES = [
  {
    key: "publications",
    file: "publications",
    query: "GET_SINGLE_PUBLICATION_QUERY",
    address: under("/about/publications/"),
  },
  {
    key: "jobs",
    file: "employment",
    query: "GET_SINGLE_JOB_QUERY",
    address: under("/about/employment/"),
  },
  {
    key: "biographies",
    file: "biographies",
    query: "GET_SINGLE_BIOGRAPHY_QUERY",
    address: under("/about/biographies/"),
  },
  {
    key: "units",
    file: "units",
    query: "GET_SINGLE_UNIT_QUERY",
    address: under("/about/units/"),
  },
  {
    key: "grants",
    file: "grants",
    query: "GET_SINGLE_FUNDING_QUERY",
    address: under("/grants/funding/"),
  },
  {
    key: "programs",
    file: "grants",
    query: "GET_SINGLE_PROGRAM_QUERY",
    address: under("/grants/programs/"),
  },
  {
    key: "posts",
    file: "news",
    query: "GET_SINGLE_POST_QUERY",
    address: under("/news/"),
  },
  {
    key: "meetings",
    file: "meetings",
    query: "GET_SINGLE_MEETING_QUERY",
    address: under("/news/meetings/"),
  },
  {
    key: "events",
    file: "events",
    query: "GET_SINGLE_EVENT_QUERY",
    address: under("/events/"),
  },
  {
    key: "pages",
    file: "page",
    query: "GET_SINGLE_PAGE_QUERY",
    address: (record) =>
      pagePath({
        ...record,
        category:
          record.category === "innovationAndDigitalServices"
            ? "innovation-and-digital-services"
            : record.category,
      }),
  },
];

// The lists and other pages with one fixed address: what the view there asks.
// The page's name is `title`, or else the first answer's CMS page title; `heading`
// is given where the page's heading is not its title. Two kinds are
// not built in: the funding list (1 MB of text, which the page asks for in any
// case) and the publications and events lists, which do not ask in this way.
// Those pages open with their heading, and the list follows.
const cmsPage = (slug) => ({
  file: "page",
  query: "GET_SINGLE_PAGE_QUERY",
  variables: { slug },
});
const all = (file, query) => ({ file, query, variables: {} });
const staffOf = (slug, shortName) => [
  { file: "units", query: "GET_SINGLE_UNIT_QUERY", variables: { slug } },
  {
    file: "biographies",
    query: "GET_BIOGRAPHIES_BY_UNIT_QUERY",
    variables: { shortName },
  },
];
const BIOGRAPHIES = all("biographies", "GET_ALL_BIOGRAPHIES_QUERY");
const JOBS = [cmsPage("employment"), all("employment", "GET_ALL_JOBS_QUERY")];
const FUNDING = [cmsPage("funding")];
const LISTS = [
  { address: "/about/", ask: [cmsPage("about-the-authority")] },
  { address: "/about/employment/", ask: JOBS },
  { address: "/news/employment/", ask: JOBS },
  {
    address: "/about/icjia-staff/",
    ask: [
      cmsPage("icjia-staff"),
      BIOGRAPHIES,
      all("units", "GET_ALL_UNITS_QUERY"),
    ],
  },
  {
    address: "/about/composition-and-membership/",
    ask: [cmsPage("composition-and-membership"), BIOGRAPHIES],
  },
  {
    address: "/news/",
    title: "News & Information",
    ask: [all("news", "GET_ALL_NEWS_QUERY")],
  },
  {
    address: "/news/press/",
    title: "Press Releases",
    ask: [all("news", "GET_ALL_PRESS_QUERY")],
  },
  {
    address: "/news/meetings/",
    title: "ICJIA Meetings",
    ask: [all("meetings", "GET_ALL_MEETINGS_QUERY")],
  },
  {
    address: "/grants/programs/",
    title: "Funded Programs",
    ask: [all("grants", "GET_ALL_PROGRAMS_QUERY")],
  },
  {
    address: "/grants/rules-regs-policies/",
    title: "Rules, Regulations, and Policies",
    ask: [
      all("rules", "GET_ALL_RULES_QUERY"),
      all("policies", "GET_ALL_POLICIES_QUERY"),
      all("regulations", "GET_ALL_REGULATIONS_QUERY"),
    ],
  },
  {
    address: "/grants/required-forms/",
    title: "Required Forms",
    ask: [all("requiredForms", "GET_ALL_REQUIRED_FORMS_QUERY")],
  },
  {
    address: "/grants/fsgu-staff/",
    title: "Federal and State Grants Unit Staff",
    ask: staffOf("federal-and-state-grants-unit", "FSGU"),
  },
  { address: "/irb/", ask: [cmsPage("irb-home")] },
  {
    address: "/irb/irb-meetings/",
    title: "IRB Meetings",
    ask: [
      {
        file: "meetings",
        query: "GET_MEETINGS_BY_CATEGORY_QUERY",
        variables: { category: "irb" },
      },
    ],
  },
  {
    address: "/innovation-and-digital-services/",
    ask: [cmsPage("innovation-and-digital-services-home")],
  },
  {
    address: "/innovation-and-digital-services/isu-staff/",
    title: "Innovation and Digital Services Staff",
    ask: staffOf("innovation-and-digital-services", "IDS"),
  },
  { address: "/grants/", ask: FUNDING },
  { address: "/grants/funding/", ask: FUNDING },
  { address: "/news/funding/", ask: FUNDING },
  {
    address: "/about/publications/",
    title: "Publications",
    heading: "ICJIA Publications",
    ask: [],
  },
  {
    address: "/news/publications/",
    title: "Publications",
    heading: "ICJIA Publications",
    ask: [],
  },
  {
    address: "/researchhub/publications/",
    title: "Publications",
    heading: "ICJIA Publications",
    ask: [],
  },
  { address: "/events/", title: "Events", heading: "ICJIA Events", ask: [] },
  {
    address: "/news/events/",
    title: "Events",
    heading: "ICJIA Events",
    ask: [],
  },
];

// The query text itself, so that the two can never differ.
function queryText({ file, query }) {
  const source = fs.readFileSync(`./src/graphql/${file}.js`, "utf8");
  const found = source.match(new RegExp(`${query}\\s*=\\s*gql\`([^\`]*)\``));
  if (!found)
    throw new Error(`generateContentPages: no ${query} in ${file}.js`);
  return found[1];
}

// The same question, for every record instead of one.
function listQuery(type, start) {
  const one = queryText(type);
  const all = one
    .replace(/query\s+\w+\s*\(\$slug: String!\)/, "query")
    .replace(
      "filters: { slug: { eq: $slug } }",
      `pagination: { limit: ${AT_ONCE}, start: ${start} }, sort: "id:asc"`
    );
  if (all.includes("$slug") || !all.includes("pagination:"))
    throw new Error(`generateContentPages: ${type.query} has a new shape`);
  return all;
}

// The record's address, or null when it has no page here: no usable slug, a
// page that redirects (./retiredPages.js), or one kept on another website (the
// CMS's "general" pages; src/router/external).
function contentPage(type, record) {
  if (!/^[\w-][\w.-]*$/.test(record.slug || "")) return null;
  if (type.key === "pages" && record.category === "general") return null;
  const address = type.address(record);
  return RETIRED.includes(address) ? null : address;
}

const oneLine = (text) =>
  String(text || "")
    .replace(/\s+/g, " ")
    .trim();
const withoutTags = (text) =>
  oneLine(
    String(text || "")
      .split("<")
      .map((part, i) => (i ? part.slice(part.indexOf(">") + 1) : part))
      .join("")
      .replace(/>/g, "")
  );
const shorten = (text, max) =>
  text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;

// Safe as text in HTML, and inside the shell's loading script, where the
// heading stands in a double-quoted JavaScript string.
const escapeText = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\\/g, "&#92;");

const HEADING =
  /(<h1\b[^>]*>)\s*Illinois Criminal Justice Information Authority\s*<\/h1>/g;

// The shell's heading stands twice: in the page, and in the script that draws
// the loading picture.
function withHeading(html, heading) {
  const found = (html.match(HEADING) || []).length;
  if (found !== 2)
    throw new Error(
      `generateContentPages: expected the shell's heading twice, found ${found}`
    );
  return html.replace(
    HEADING,
    (all, open) => `${open}${escapeText(heading)}</h1>`
  );
}

// Staff names that editors put in "searchMeta" are kept out of the site's
// public files (SEC-12, searchIndexAndSitemap.js).
const publicFields = (name, value) =>
  name === "searchMeta" ? undefined : value;

function withAnswer(html, question, variables, data) {
  const answer = JSON.stringify(
    { query: queryText(question), variables, data },
    publicFields
  ).replace(/</g, "\\u003c");
  const block = `<script type="application/json" data-cms-answer>${answer}</script></head>`;
  if (!html.includes("</head>"))
    throw new Error("generateContentPages: no </head> in index.html");
  return html.replace("</head>", () => block);
}

function withHead(html, address, name, summary, heading) {
  const title = oneLine(name);
  const [, siteDescription] =
    html.match(/<meta\s+name="description"\s+content="([^"]*)"/) || [];
  const shell = {
    title: `ICJIA | ${title}`,
    description: shorten(withoutTags(summary), 300) || siteDescription,
  };
  return withHeading(
    renderShell(html, { fullPath: address, shell }),
    heading || title
  );
}

function renderContentPage(html, type, record) {
  // A person's `title` is their position; an event has a `name`.
  const { fullName, suffix } = record;
  const name = fullName || record.title || record.name;
  return withAnswer(
    withHead(
      html,
      contentPage(type, record),
      name,
      record.summary,
      oneLine(fullName && suffix ? `${fullName}, ${suffix}` : name)
    ),
    type,
    { slug: record.slug },
    { [type.key]: [record] }
  );
}

function renderListPage(html, { address, title, heading, ask }, answers) {
  const [page = {}] = (answers[0] && answers[0].pages) || [];
  return ask.reduce(
    (out, question, i) =>
      withAnswer(out, question, question.variables, answers[i]),
    withHead(html, address, title || page.title, page.summary, heading)
  );
}

async function answer(api, query, variables) {
  const { data } = await api.postWithRetry("/graphql", { query, variables });
  if (data.errors || !data.data)
    throw new Error(
      `generateContentPages: ${JSON.stringify(data.errors)} for ${query}`
    );
  return data.data;
}

async function records(api, type) {
  const found = [];
  for (let start = 0; ; start += AT_ONCE) {
    const part = (await answer(api, listQuery(type, start)))[type.key];
    found.push(...part);
    if (part.length < AT_ONCE) return found;
  }
}

function write(address, html) {
  const file = path.join("./dist", address, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

async function writeAll() {
  const shell = fs.readFileSync("./dist/index.html", "utf8");
  const api = createApiClient("https://agency5.icjia-api.cloud");
  // Hand-built pages have theirs already (generatePageShells.js)
  const taken = new Set(
    manualPages.filter((page) => page.shell).map((page) => page.fullPath)
  );

  const asked = new Map(); // two lists may ask the same question
  const once = (question) => {
    const key = `${question.query} ${JSON.stringify(question.variables)}`;
    if (!asked.has(key))
      asked.set(key, answer(api, queryText(question), question.variables));
    return asked.get(key);
  };
  const [lists, ...found] = await Promise.all([
    Promise.all(LISTS.map(({ ask }) => Promise.all(ask.map(once)))),
    ...TYPES.map((type) => records(api, type)),
  ]);

  LISTS.forEach((list, i) => {
    write(list.address, renderListPage(shell, list, lists[i]));
    taken.add(list.address);
  });
  TYPES.forEach((type, i) => {
    for (const record of found[i]) {
      const address = contentPage(type, record);
      if (!address || taken.has(address)) continue;
      write(address, renderContentPage(shell, type, record));
      taken.add(address);
    }
  });
  console.log(`Content pages written: ${taken.size}`);
}

module.exports = {
  TYPES,
  LISTS,
  queryText,
  listQuery,
  contentPage,
  renderContentPage,
  renderListPage,
};

if (require.main === module) {
  writeAll().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
