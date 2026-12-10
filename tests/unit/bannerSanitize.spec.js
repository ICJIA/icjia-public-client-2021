/* eslint-env mocha */
// =============================================================================
// Banner.vue puts the CMS's banner text on the page as HTML. Every other CMS
// HTML on the site goes through DOMPurify; the banner did not (v1.5.161). The
// banner is not shown today (Home.vue has it commented out), so this keeps it
// safe for whenever it is turned back on. Synthetic text, never the CMS.
// =============================================================================
import { expect } from "chai";
import { mount } from "@vue/test-utils";
import Vuetify from "vuetify";
import Banner from "@/components/Banner.vue";

const render = (bannerText) =>
  mount(Banner, {
    vuetify: new Vuetify(),
    propsData: {
      item: { bannerText, bannerColor: "blue", whiteText: true },
    },
  }).find(".banner-text");

describe("Banner text is sanitized", () => {
  it("keeps ordinary HTML", () => {
    const span = render(
      'Read <a href="/news/">the news</a> <strong>now</strong>'
    );
    expect(span.find("a").attributes("href")).to.equal("/news/");
    expect(span.find("strong").text()).to.equal("now");
  });

  it("drops scripts and event handlers", () => {
    const html = render(
      'Hi<script>window.x=1</script><img src="x" onerror="window.x=1">'
    ).html();
    expect(html).to.not.include("<script");
    expect(html).to.not.include("onerror");
    expect(html).to.include("Hi");
  });

  it("drops javascript: links", () => {
    const span = render('<a href="javascript:alert(1)">x</a>');
    expect(span.find("a").attributes("href")).to.equal(undefined);
  });

  it("renders nothing harmful when there is no text", () => {
    expect(render(undefined).text()).to.equal("");
  });
});
