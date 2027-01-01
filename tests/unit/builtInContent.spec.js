/* eslint-env mocha */
// =============================================================================
// Content built into each CMS page (v1.5.182)
//
// Every CMS address served the same index.html. The page had the title "ICJIA",
// no heading and no content until the CMS answered, about 300 ms after the
// browser called it loaded. A crawler that reads the page at that moment
// (Siteimprove listed 1,254 pages as "missing headings" in December 2026) read
// an empty page. The build now writes dist/<path>/index.html for each CMS
// record: the app shell with that page's own title, heading and head tags, and
// the CMS's answer to that page's one question. The app draws that answer at
// once, asks the CMS as before, and redraws only if the answer has changed.
// =============================================================================
import { expect } from "chai";
import fs from "fs";
import path from "path";
import { mount, createLocalVue } from "@vue/test-utils";
import shim from "@/mixins/apollo-shim";
import { builtInAnswer } from "@/gql-client";
import { EventBus } from "@/event-bus";
import VueRouter from "vue-router";
import { redirects } from "@/router/redirects";
import { hub } from "@/router/hub";
import { news } from "@/router/news";
import { grants } from "@/router/grants";
import { irb } from "@/router/irb";
import { events } from "@/router/events";
import { about } from "@/router/about";
import { informationSystems } from "@/router/informationSystems";
import { GET_SINGLE_PUBLICATION_QUERY } from "@/graphql/publications";
import { GET_SINGLE_JOB_QUERY } from "@/graphql/employment";
import { GET_SINGLE_BIOGRAPHY_QUERY } from "@/graphql/biographies";
import { GET_SINGLE_UNIT_QUERY } from "@/graphql/units";
import {
  GET_SINGLE_FUNDING_QUERY,
  GET_SINGLE_PROGRAM_QUERY,
} from "@/graphql/grants";
import { GET_SINGLE_POST_QUERY } from "@/graphql/news";
import { GET_SINGLE_MEETING_QUERY } from "@/graphql/meetings";
import { GET_SINGLE_EVENT_QUERY } from "@/graphql/events";
import { GET_SINGLE_PAGE_QUERY } from "@/graphql/page";

const {
  TYPES,
  LISTS,
  queryText,
  listQuery,
  contentPage,
  renderContentPage,
  renderListPage,
} = require("../../generators/generateContentPages");

const SHELL =
  '<!DOCTYPE html><html lang="en"><head>' +
  '<meta name="description" content="The agency."/>' +
  '<link rel="canonical" href="https://icjia.illinois.gov/"/>' +
  '<meta property="og:title" content="ICJIA"/>' +
  '<meta property="og:description" content="The agency."/>' +
  '<meta property="og:url" content="https://icjia.illinois.gov/"/>' +
  '<meta name="twitter:title" content="ICJIA"/>' +
  '<meta name="twitter:description" content="The agency."/>' +
  "<title>ICJIA | Illinois Criminal Justice Information Authority</title>" +
  '</head><body><div id="app"><h1 style="position:absolute">\n' +
  "  Illinois Criminal Justice Information Authority\n</h1></div>" +
  '<script>document.getElementById("app").innerHTML = "<h1 style=\'position:absolute\'>' +
  'Illinois Criminal Justice Information Authority</h1>";</script></body></html>';

const publication = TYPES.find((t) => t.key === "publications");
const page = TYPES.find((t) => t.key === "pages");
const RECORD = {
  id: "1",
  title: ' The "Zone 3"  </script><b>Report</b> \\ A & B',
  slug: "zone-3",
  summary: "What the <em>report</em>\n found.",
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("The page the build writes for a CMS record", () => {
  const html = renderContentPage(SHELL, publication, RECORD);

  it("has the record's own title, heading, summary and address", () => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const name = 'The "Zone 3" </script><b>Report</b> \\ A & B';
    expect(doc.title).to.equal(`ICJIA | ${name}`);
    expect(doc.querySelector("h1").textContent.trim()).to.equal(name);
    expect(
      doc.querySelector('meta[name="description"]').getAttribute("content")
    ).to.equal("What the report found.");
    expect(
      doc.querySelector('link[rel="canonical"]').getAttribute("href")
    ).to.equal("https://icjia.illinois.gov/about/publications/zone-3/");
  });

  it("keeps the heading when the loading script redraws the page", () => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const script = [...doc.querySelectorAll("body script")].find((s) =>
      s.textContent.includes("innerHTML")
    ).textContent;
    const app = { innerHTML: "" };
    new Function("document", script)({ getElementById: () => app });
    const box = document.createElement("div");
    box.innerHTML = app.innerHTML;
    expect(box.querySelector("h1").textContent).to.equal(
      'The "Zone 3" </script><b>Report</b> \\ A & B'
    );
  });

  it("carries the CMS's answer whole, and no text in it can end the block", () => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const block = JSON.parse(
      doc.querySelector("script[data-cms-answer]").textContent
    );
    expect(block.variables).to.deep.equal({ slug: "zone-3" });
    expect(block.data).to.deep.equal({ publications: [RECORD] });
  });

  it("keeps the site's description for a record with no summary", () => {
    const plain = renderContentPage(SHELL, publication, {
      ...RECORD,
      summary: null,
    });
    expect(plain).to.include(
      '<meta name="description" content="The agency."/>'
    );
  });

  it("names a person's page by the person, not by their position", () => {
    const person = {
      slug: "jo-doe",
      title: "Research Analyst",
      fullName: "Jo Doe",
      suffix: "Ph.D.",
    };
    const doc = new DOMParser().parseFromString(
      renderContentPage(
        SHELL,
        TYPES.find((t) => t.key === "biographies"),
        person
      ),
      "text/html"
    );
    expect(doc.title).to.equal("ICJIA | Jo Doe");
    expect(doc.querySelector("h1").textContent.trim()).to.equal(
      "Jo Doe, Ph.D."
    );
  });

  it("keeps a dollar sign in a title as it is", () => {
    const title = "$30-Million Grant: $1 & $& more";
    const doc = new DOMParser().parseFromString(
      renderContentPage(SHELL, publication, { ...RECORD, title }),
      "text/html"
    );
    expect(doc.title).to.equal(`ICJIA | ${title}`);
    expect(doc.querySelector("h1").textContent.trim()).to.equal(title);
  });

  it("stops the build when the shell's heading is not where it was", () => {
    expect(() =>
      renderContentPage(SHELL.replace(/<h1/, "<h2"), publication, RECORD)
    ).to.throw(/heading/);
  });
});

describe("The page the build writes for a list", () => {
  const list = LISTS.find((l) => l.address === "/about/employment/");
  const html = renderListPage(SHELL, list, [
    { pages: [{ title: " Employment " }] },
    { jobs: [{ title: "Analyst", searchMeta: "A Person" }] },
  ]);
  const doc = new DOMParser().parseFromString(html, "text/html");

  it("has the list's title, heading and address", () => {
    expect(doc.title).to.equal("ICJIA | Employment");
    expect(doc.querySelector("h1").textContent.trim()).to.equal("Employment");
    expect(
      doc.querySelector('link[rel="canonical"]').getAttribute("href")
    ).to.equal("https://icjia.illinois.gov/about/employment/");
  });

  it("keeps the heading of a list whose heading is not its title", () => {
    const events = LISTS.find((l) => l.address === "/events/");
    const page = new DOMParser().parseFromString(
      renderListPage(SHELL, events, []),
      "text/html"
    );
    expect(page.title).to.equal("ICJIA | Events");
    expect(page.querySelector("h1").textContent.trim()).to.equal(
      "ICJIA Events"
    );
  });

  it("carries one answer for each question, without the search words kept out of public files", () => {
    const blocks = [...doc.querySelectorAll("script[data-cms-answer]")].map(
      (el) => JSON.parse(el.textContent)
    );
    expect(blocks.map((b) => b.variables)).to.deep.equal([
      { slug: "employment" },
      {},
    ]);
    expect(blocks[1].data).to.deep.equal({ jobs: [{ title: "Analyst" }] });
  });
});

describe("Which records get a page", () => {
  it("leaves out a record with no address of its own, and one that is unsafe as a folder", () => {
    for (const slug of [null, "", "..", "a/b", "../x"])
      expect(contentPage(publication, { ...RECORD, slug }), slug).to.equal(
        null
      );
    expect(contentPage(publication, RECORD)).to.equal(
      "/about/publications/zone-3/"
    );
  });

  it("gives a CMS page the address the site uses, and none to a page kept elsewhere", () => {
    const at = (category, slug) => contentPage(page, { category, slug });
    expect(at("about", "foia")).to.equal("/about/foia/");
    expect(at("innovationAndDigitalServices", "drone")).to.equal(
      "/innovation-and-digital-services/drone/"
    );
    expect(at("about", "icjia-umich-partnership")).to.equal(
      "/partners/icjia-umich-partnership/"
    );
    expect(at("about", "policies")).to.equal(null); // redirects
    expect(at("general", "i2i")).to.equal(null); // another website
  });
});

describe("The question asked at build time", () => {
  const asked = {
    publications: GET_SINGLE_PUBLICATION_QUERY,
    jobs: GET_SINGLE_JOB_QUERY,
    biographies: GET_SINGLE_BIOGRAPHY_QUERY,
    units: GET_SINGLE_UNIT_QUERY,
    grants: GET_SINGLE_FUNDING_QUERY,
    programs: GET_SINGLE_PROGRAM_QUERY,
    posts: GET_SINGLE_POST_QUERY,
    meetings: GET_SINGLE_MEETING_QUERY,
    events: GET_SINGLE_EVENT_QUERY,
    pages: GET_SINGLE_PAGE_QUERY,
  };

  it("is the very question the page asks, for every kind of page", () => {
    expect(TYPES.map((t) => t.key).sort()).to.deep.equal(
      Object.keys(asked).sort()
    );
    for (const type of TYPES)
      expect(queryText(type), type.key).to.equal(asked[type.key]);
  });

  // What the view at an address asks when it opens, by the site's own routes,
  // in the order src/router/index.js has them.
  createLocalVue().use(VueRouter);
  const router = new VueRouter({
    mode: "abstract",
    routes: [
      ...redirects,
      ...about,
      ...hub,
      ...irb,
      ...events,
      ...news,
      ...grants,
      ...informationSystems,
    ],
  });
  const askedAt = async (address) => {
    const { route } = router.resolve(address);
    const loader = route.matched[0].components.default;
    const view = (await loader()).default;
    return Object.values(view.apollo || {}).map(({ query, variables }) => ({
      query,
      variables: variables.call({ $route: route }),
    }));
  };

  it("is the one the view at that address asks, for every kind of record", async () => {
    for (const type of TYPES) {
      const record = { slug: "some-slug", category: "about" };
      expect(await askedAt(contentPage(type, record)), type.key).to.deep.equal([
        { query: queryText(type), variables: { slug: "some-slug" } },
      ]);
    }
  });

  it("is among those the view at that address asks, for every list", async () => {
    expect(LISTS.length).to.be.greaterThan(20);
    for (const { address, ask } of LISTS) {
      if (!ask.length) continue; // only its heading is built in
      const asks = await askedAt(address);
      for (const question of ask)
        expect(asks, address).to.deep.include({
          query: queryText(question),
          variables: question.variables,
        });
    }
  });

  it("asks for every record's same fields, a part at a time", () => {
    for (const type of TYPES) {
      const all = listQuery(type, 250);
      expect(all, type.key).to.match(/^\s*query \{/);
      expect(all, type.key).to.include(
        'pagination: { limit: 250, start: 250 }, sort: "id:asc"'
      );
      expect(all, type.key).to.not.include("$slug");
    }
  });
});

describe("Drawing the built-in answer", () => {
  const QUERY = "query one($slug: String!) { things { id title } }";
  const realFetch = global.fetch;
  let calls;
  let reply;

  const block = (data, query = QUERY, slug = "a") => {
    const el = document.createElement("script");
    el.type = "application/json";
    el.setAttribute("data-cms-answer", "");
    el.textContent = JSON.stringify({ query, variables: { slug }, data });
    document.head.appendChild(el);
  };
  const View = (seen) => ({
    data: () => ({ thing: null, failed: null }),
    render(h) {
      return h("main", [
        this.$apollo.loading ? h("i", "loading") : null,
        this.thing ? h("h1", this.thing.title) : null,
        this.failed ? h("b", "error") : null,
      ]);
    },
    apollo: {
      things: {
        fetchPolicy: "no-cache",
        query: QUERY,
        variables: () => ({ slug: "a" }),
        error() {
          this.failed = true;
        },
        result({ data }) {
          seen.push(data.things.length);
          this.thing = data.things[0] || null;
          // as the views do: the record they are given is changed in place
          if (this.thing) this.thing.tags = ["changed"];
        },
      },
    },
  });
  const draw = (seen) => {
    const localVue = createLocalVue();
    localVue.mixin(shim);
    return mount(View(seen), { localVue });
  };

  beforeEach(() => {
    calls = 0;
    global.fetch = window.fetch = async () => {
      calls++;
      return reply();
    };
  });
  afterEach(() => {
    global.fetch = window.fetch = realFetch;
    document
      .querySelectorAll("script[data-cms-answer]")
      .forEach((el) => el.remove());
  });
  const answers = (data) => () => ({ ok: true, json: async () => ({ data }) });
  const RECORDS = { things: [{ id: "1", title: "Report" }] };

  it("draws the heading in the first render, before the CMS answers", async () => {
    reply = answers(RECORDS);
    block(RECORDS);
    const seen = [];
    const view = draw(seen);
    expect(view.find("h1").text()).to.equal("Report");
    expect(view.find("i").exists(), "loading").to.equal(false);
    await flush();
    expect(calls, "the CMS is still asked").to.equal(1);
    expect(seen, "the same answer is not drawn twice").to.deep.equal([1]);
  });

  it("shows an edit made in the CMS since the build", async () => {
    reply = answers({ things: [{ id: "1", title: "Report, corrected" }] });
    block(RECORDS);
    let told = 0;
    const tell = () => told++;
    EventBus.$on("content-changed", tell);
    const view = draw([]);
    expect(view.find("h1").text()).to.equal("Report");
    await flush();
    await flush();
    EventBus.$off("content-changed", tell);
    expect(view.find("h1").text()).to.equal("Report, corrected");
    expect(told, "the list of contents is told").to.equal(1);
  });

  it("hands on the empty answer for a record taken down since the build", async () => {
    reply = answers({ things: [] });
    block(RECORDS);
    const seen = [];
    const view = draw(seen);
    await flush();
    await flush();
    expect(seen).to.deep.equal([1, 0]);
    expect(view.find("h1").exists()).to.equal(false);
  });

  it("keeps the page when the CMS cannot answer", async () => {
    reply = () => ({ ok: false, status: 502 });
    block(RECORDS);
    const view = draw([]);
    await flush();
    await flush();
    expect(view.find("h1").text()).to.equal("Report");
    expect(view.find("b").exists(), "error").to.equal(false);
  });

  it("is used once, and only for its own question", () => {
    block(RECORDS);
    expect(builtInAnswer(QUERY, { slug: "b" })).to.equal(null);
    expect(builtInAnswer("query other { x }", { slug: "a" })).to.equal(null);
    expect(
      builtInAnswer(QUERY, { slug: "a" }, "https://elsewhere.example/graphql")
    ).to.equal(null);
    expect(builtInAnswer(QUERY, { slug: "a" }).data).to.deep.equal(RECORDS);
    expect(builtInAnswer(QUERY, { slug: "a" })).to.equal(null);
  });

  it("works as before on a page with no built-in answer", async () => {
    reply = answers(RECORDS);
    const view = draw([]);
    expect(view.find("h1").exists()).to.equal(false);
    expect(view.find("i").exists(), "loading").to.equal(true);
    await flush();
    await flush();
    expect(view.find("h1").text()).to.equal("Report");
  });
});

describe("The build", () => {
  it("writes the pages after the hand-built ones, whose head tags they keep", () => {
    const { scripts } = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")
    );
    expect(scripts.postbuild).to.match(
      /generatePageShells && node \.\/generators\/generateContentPages$/
    );
  });
});
