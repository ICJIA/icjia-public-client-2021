// =============================================================================
// Vue component tests
// Validates rendering, props, a11y attributes, and behavior of key components.
// Requires: @vue/test-utils, chai, vuetify
// =============================================================================
import { expect } from "chai";
import { mount, shallowMount, createLocalVue } from "@vue/test-utils";
import Vuetify from "vuetify";
import VueRouter from "vue-router";

import SkipLink from "@/components/SkipLink.vue";
import Banner from "@/components/Banner.vue";
import Disclaimer from "@/components/Disclaimer.vue";

const localVue = createLocalVue();
localVue.use(VueRouter);

// Vuetify must be instantiated per-test (not on localVue for Vuetify 2)
let vuetify;

beforeEach(() => {
  vuetify = new Vuetify();
});

// ---------------------------------------------------------------------------
// SkipLink
// ---------------------------------------------------------------------------
describe("SkipLink component", () => {
  it("renders a skip-to-content link", () => {
    const router = new VueRouter();
    const wrapper = shallowMount(SkipLink, { localVue, vuetify, router });
    const link = wrapper.find("#skip-to-content");
    expect(link.exists()).to.be.true;
  });

  it("exposes 'Skip to main content' as the accessible name via visible text", () => {
    // The v1.5.3 rewrite removed aria-label because the visible text is
    // already "Skip to main content" — carrying both would risk sia-r38
    // "Visible label and accessible name do not match" and adds nothing
    // for screen readers.
    const router = new VueRouter();
    const wrapper = shallowMount(SkipLink, { localVue, vuetify, router });
    const link = wrapper.find("#skip-to-content");
    expect(link.text().trim()).to.equal("Skip to main content");
  });

  it("has correct text content", () => {
    const router = new VueRouter();
    const wrapper = shallowMount(SkipLink, { localVue, vuetify, router });
    expect(wrapper.text()).to.include("Skip to main content");
  });

  it("is wrapped in a nav element", () => {
    const router = new VueRouter();
    const wrapper = shallowMount(SkipLink, { localVue, vuetify, router });
    expect(wrapper.element.tagName).to.equal("NAV");
  });

  it("links to #content via href (not router-link)", () => {
    // The v1.5.3 rewrite switched from <router-link to="#content"> to a
    // plain <a href> so the skip action doesn't trigger a Vue Router
    // navigation — hash-only navigation should stay within the current
    // route and let the @click handler manage focus. The target is #content
    // (v1.5.70), not #main-content: main also holds the breadcrumb bar and
    // the section links, which the skip link now passes as well.
    const router = new VueRouter();
    const wrapper = shallowMount(SkipLink, { localVue, vuetify, router });
    const link = wrapper.find("#skip-to-content");
    expect(link.attributes("href")).to.equal("#content");
  });

  it("moves focus to #content when activated", async () => {
    const router = new VueRouter();
    const content = document.createElement("div");
    content.id = "content";
    content.setAttribute("tabindex", "-1");
    document.body.appendChild(content);
    const wrapper = shallowMount(SkipLink, {
      localVue,
      vuetify,
      router,
      attachTo: document.body,
    });
    await wrapper.find("#skip-to-content").trigger("click");
    expect(document.activeElement).to.equal(content);
    wrapper.destroy();
    content.remove();
  });
});

// ---------------------------------------------------------------------------
// Banner / Disclaimer — rendering tests
// ---------------------------------------------------------------------------
// Vuetify's components are registered for the unit tests (tests/unit/vuetify.js),
// so these render in full: v-alert and v-card included.
describe("Banner component", () => {
  it("renders nothing when item is null", () => {
    const wrapper = shallowMount(Banner, {
      localVue,
      vuetify,
      propsData: { item: null },
    });
    expect(wrapper.html()).to.equal("");
  });

  const banner = (extra = {}) =>
    mount(Banner, {
      localVue,
      vuetify,
      propsData: {
        item: {
          bannerColor: "#333",
          whiteText: true,
          dismissable: false,
          bannerText: "Offices <strong>closed</strong> Friday",
          ...extra,
        },
      },
    });

  it("renders alert when item is provided", () => {
    const wrapper = banner();
    const alert = wrapper.find(".v-alert");
    expect(alert.exists()).to.equal(true);
    expect(alert.attributes("role")).to.equal("alert");
    expect(wrapper.find(".banner-text").html()).to.include(
      "Offices <strong>closed</strong> Friday"
    );
    expect(alert.classes()).to.include("theme--dark");
  });

  it("passes dismissible prop correctly", async () => {
    expect(banner().find(".v-alert__dismissible").exists()).to.equal(false);
    const wrapper = banner({ dismissable: true });
    const close = wrapper.find(".v-alert__dismissible");
    expect(close.exists()).to.equal(true);
    await close.trigger("click");
    expect(wrapper.vm.alert).to.equal(false);
  });

  it("has a render method that returns HTML string", () => {
    const wrapper = shallowMount(Banner, {
      localVue,
      vuetify,
      propsData: {
        item: {
          bannerColor: "#333",
          whiteText: true,
          dismissable: false,
          bannerText: "Test",
        },
      },
    });
    const result = wrapper.vm.render("**bold text**");
    expect(result).to.include("<strong>bold text</strong>");
  });

  it("render() method sanitizes XSS in markdown input", () => {
    const wrapper = shallowMount(Banner, {
      localVue,
      vuetify,
      propsData: {
        item: {
          bannerColor: "#333",
          whiteText: true,
          dismissable: false,
          bannerText: "Test",
        },
      },
    });
    const result = wrapper.vm.render('<script>alert("xss")</script>Safe');
    expect(result).to.not.include("<script");
    expect(result).to.include("Safe");
  });
});

// ---------------------------------------------------------------------------
// Disclaimer
// ---------------------------------------------------------------------------
describe("Disclaimer component", () => {
  it("renders nothing when disclaimer array is empty", () => {
    const wrapper = shallowMount(Disclaimer, {
      localVue,
      vuetify,
      propsData: { disclaimer: [] },
    });
    expect(wrapper.html()).to.equal("");
  });

  const disclaimer = (body = "Read the **terms**.") =>
    mount(Disclaimer, {
      localVue,
      vuetify,
      propsData: { disclaimer: [{ label: "Disclaimer", body }] },
    });

  it("renders disclaimer label as h2", () => {
    expect(disclaimer().find("h2").text()).to.equal("Disclaimer");
  });

  it("renders body content via markdown", () => {
    expect(disclaimer().find(".markdown-body div").html()).to.include(
      "<strong>terms</strong>"
    );
  });

  it("has id=disclaimer on container", () => {
    const card = disclaimer().find("#disclaimer");
    expect(card.exists()).to.equal(true);
    expect(card.classes()).to.include("v-card");
  });

  it("sanitizes XSS in disclaimer body", () => {
    const html = disclaimer(
      '<img src=x onerror="alert(1)"><script>alert(2)</script>Safe'
    ).find(".markdown-body div").html();
    expect(html).to.not.include("onerror");
    expect(html).to.not.include("<script");
    expect(html).to.include("Safe");
  });
});

import EventToggle from "@/components/EventToggle.vue";

describe("EventToggle component", () => {
  it("emits toggleRange(0) on mount (current & ongoing default)", () => {
    const wrapper = shallowMount(EventToggle, { localVue, vuetify });
    expect(wrapper.emitted("toggleRange")[0]).to.deep.equal([0]);
  });

  it("emits toggleRange with the selected monthsBack on change", async () => {
    const wrapper = shallowMount(EventToggle, { localVue, vuetify });
    wrapper.vm.monthsBack = 12;
    await wrapper.vm.$nextTick();
    const emits = wrapper.emitted("toggleRange");
    expect(emits[emits.length - 1]).to.deep.equal([12]);
  });

  it("offers five range options (current + 6/12/18/24)", () => {
    const wrapper = shallowMount(EventToggle, { localVue, vuetify });
    expect(wrapper.vm.rangeItems.map((o) => o.monthsBack)).to.deep.equal([
      0, 6, 12, 18, 24,
    ]);
  });
});
