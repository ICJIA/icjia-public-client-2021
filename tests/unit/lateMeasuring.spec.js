/* eslint-env mocha */
// =============================================================================
// What is measured or read once, as the page is drawn (v1.5.182)
//
// A page now has its content in the first render. The list of contents reads
// the page's headings, and the section bar the width of its current link, at
// that moment: before the page's later parts and the fonts have arrived.
// =============================================================================
import { expect } from "chai";
import { mount, createLocalVue } from "@vue/test-utils";
import Vuetify from "vuetify";
import Toc from "@/components/Toc.vue";
import { EventBus } from "@/event-bus";
import ContextNavTabs from "@/components/ContextNavTabs";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("List of contents", () => {
  let page;
  let state;
  const draw = () => {
    const localVue = createLocalVue();
    localVue.filter("upperCase", (text) => text.toUpperCase());
    return mount(Toc, {
      localVue,
      vuetify: new Vuetify(),
      mocks: { $route: { path: "/about/" } },
    });
  };
  const entries = (toc) =>
    toc.findAll("a").wrappers.map((a) => a.attributes("href"));

  beforeEach(() => {
    state = "interactive";
    Object.defineProperty(document, "readyState", {
      configurable: true,
      get: () => state,
    });
    page = document.createElement("div");
    page.innerHTML =
      '<h2 id="one">One</h2><div data-not-in-contents><h2 id="a-person">A person</h2></div>' +
      '<div id="disclaimer"><h2 id="notice">Notice</h2></div>';
    document.body.appendChild(page);
  });
  afterEach(() => {
    delete document.readyState;
    page.remove();
  });

  it("has the page's sections, not its people or the notice at its foot", async () => {
    const toc = draw();
    await tick();
    expect(entries(toc)).to.deep.equal(["/about/#one"]);
    toc.destroy();
  });

  it("adds a section that arrives before the page has loaded, once", async () => {
    const toc = draw();
    await tick();
    page.insertAdjacentHTML("beforeend", '<h2 id="files">Attachments</h2>');
    state = "complete";
    window.dispatchEvent(new window.Event("load"));
    await tick();
    expect(entries(toc)).to.deep.equal(["/about/#one", "/about/#files"]);
    toc.destroy();
  });
});

describe("List of contents, after an edit in the CMS", () => {
  it("follows the headings the page now has", async () => {
    const page = document.createElement("div");
    page.innerHTML = '<h2 id="old">Old</h2>';
    document.body.appendChild(page);
    const localVue = createLocalVue();
    localVue.filter("upperCase", (text) => text.toUpperCase());
    const toc = mount(Toc, {
      localVue,
      vuetify: new Vuetify(),
      mocks: { $route: { path: "/about/" } },
    });
    await tick();
    page.innerHTML = '<h2 id="new">New</h2>';
    EventBus.$emit("content-changed");
    await tick();
    const links = toc.findAll("a").wrappers.map((a) => a.attributes("href"));
    toc.destroy();
    page.remove();
    expect(links).to.deep.equal(["/about/#new"]);
  });
});

describe("Section bar", () => {
  it("measures its links again when the fonts arrive, and not once it is gone", () => {
    const { mounted, beforeDestroy, methods } = ContextNavTabs.options;
    const listeners = new Set();
    const real = document.fonts;
    document.fonts = {
      addEventListener: (name, f) => name === "loadingdone" && listeners.add(f),
      removeEventListener: (name, f) => listeners.delete(f),
    };
    const measured = [];
    const bar = {
      $refs: { items: { onResize: () => measured.push("bar") } },
      onResize: () => measured.push("line"),
    };
    bar.measureAgain = methods.measureAgain.bind(bar);
    try {
      [].concat(mounted).pop().call(bar);
      listeners.forEach((f) => f());
      expect(measured).to.deep.equal(["bar", "line"]);
      [].concat(beforeDestroy).pop().call(bar);
      expect(listeners.size).to.equal(0);
    } finally {
      document.fonts = real;
    }
  });
});
