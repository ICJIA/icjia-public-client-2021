// =============================================================================
// Links to a place on the same page (src/utils/inPageLink.js). index.html has
// <base href="/">, so without this a footnote link opened the home page.
// =============================================================================
import { expect } from "chai";
import { followInPageLink } from "@/utils/inPageLink";

describe("followInPageLink", () => {
  let content, scrolled;
  const click = (selector) => {
    const event = new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    // jsdom cannot navigate: stop it after the content's own listener.
    let prevented;
    document.addEventListener(
      "click",
      (e) => {
        prevented = e.defaultPrevented;
        e.preventDefault();
      },
      { once: true }
    );
    document.querySelector(selector).dispatchEvent(event);
    return prevented;
  };

  beforeEach(() => {
    scrolled = [];
    document.body.innerHTML =
      '<div id="content"><a id="fnref1" href="#fn1">[1]</a>' +
      '<a id="other" href="/about/">About</a><a id="top" href="#">Top</a>' +
      '<a id="gone" href="#nowhere">Gone</a><a id="own" href="#fn1">Own</a>' +
      '<a id="encoded" href="#a%20b">Encoded</a><h2 id="a b">Section</h2>' +
      '<ol><li id="fn1">Note <a id="back" href="#fnref1"><span id="arrow">↩︎</span></a></li></ol></div>';
    content = document.getElementById("content");
    document
      .getElementById("own")
      .addEventListener("click", (e) => e.preventDefault());
    content.addEventListener("click", (e) =>
      followInPageLink(e, (el) => scrolled.push(el.id))
    );
  });

  it("goes to the footnote and moves keyboard focus there", () => {
    expect(click("#fnref1")).to.equal(true);
    expect(scrolled).to.deep.equal(["fn1"]);
    expect(document.activeElement.id).to.equal("fn1");
  });

  it("goes back to the text when the arrow inside the link is clicked", () => {
    expect(click("#arrow")).to.equal(true);
    expect(document.activeElement.id).to.equal("fnref1");
  });

  it("finds a percent-encoded target", () => {
    click("#encoded");
    expect(scrolled).to.deep.equal(["a b"]);
  });

  it("stays on the page when the target does not exist", () => {
    expect(click("#gone")).to.equal(true);
    expect(scrolled).to.deep.equal([]);
  });

  it("leaves other links, and links that handle their own click, alone", () => {
    expect(click("#other")).to.equal(false);
    expect(click("#top")).to.equal(false);
    click("#own");
    expect(scrolled).to.deep.equal([]);
  });
});
