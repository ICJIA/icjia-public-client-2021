import { VTabs } from "vuetify/lib";
import VTabsBar from "vuetify/lib/components/VTabs/VTabsBar";
import { convertToUnit } from "vuetify/lib/util/helpers";
import { revealOffset } from "@/utils/slideGroup";

// The scrolling row of links in a context navigation bar (AppNavContext,
// AppNavContextBottom): v-tabs, except that a link reached by Tab is scrolled
// wholly into the bar. Vuetify's bar scrolled a link at its right edge 40% of
// the link's width further than needed, so a link wider than about 70% of the
// bar went past its left edge instead: at 375 px, Tab left a link partly
// hidden, and partly under a scroll arrow, in 5 of the 6 bars tried ("Funded
// Programs", "Web Applications", "Staff Organization").

const ContextTabsBar = VTabsBar.extend({
  name: "context-tabs-bar",

  methods: {
    // A bar that is gone does not measure itself. App.vue rebuilds the bars
    // for every address, and Vuetify measures a bar in the next animation
    // frame: on a first load the bar built for the router's start address "/"
    // is destroyed when the real address arrives, and the measurement already
    // queued ran on it. With no current link to select, Vuetify's
    // scrollIntoView reads this.$refs.wrapper, which no longer exists
    // ("Cannot read properties of undefined (reading 'getBoundingClientRect')",
    // the dev server's red overlay on about one load in twenty).
    scrollIntoView() {
      if (!this.$refs.wrapper) return;
      VTabsBar.options.methods.scrollIntoView.call(this);
    },
    // Vuetify's handler, with revealOffset (src/utils/slideGroup.js). Widths
    // are read now: fonts that load after the bar is measured change them.
    onFocusin(e) {
      if (!this.isOverflowing) return;
      const item = this.items.find((vm) => vm.$el.contains(e.target));
      if (!item) return;
      this.scrollOffset = revealOffset(
        { left: item.$el.offsetLeft, width: item.$el.clientWidth },
        {
          content: this.$refs.content.clientWidth,
          wrapper: this.$refs.wrapper.clientWidth,
        },
        this.scrollOffset
      );
    },
  },
});

// Exported for tests/unit/contextBarDestroyed.spec.js.
export { ContextTabsBar };

export default VTabs.extend({
  name: "context-nav-tabs",

  // The line under the current link is as wide as the link was when it was
  // measured. The site's fonts often arrive after that and change the width:
  // measure again when they have.
  mounted() {
    if (document.fonts && document.fonts.addEventListener)
      document.fonts.addEventListener("loadingdone", this.measureAgain);
  },
  beforeDestroy() {
    if (document.fonts && document.fonts.removeEventListener)
      document.fonts.removeEventListener("loadingdone", this.measureAgain);
  },

  methods: {
    measureAgain() {
      if (this.$refs.items) this.$refs.items.onResize();
      this.onResize();
    },
    // VTabs' own genBar, with the bar above.
    genBar(items, slider) {
      const data = {
        style: {
          height: convertToUnit(this.height),
        },
        props: {
          activeClass: this.activeClass,
          centerActive: this.centerActive,
          dark: this.dark,
          light: this.light,
          mandatory: !this.optional,
          mobileBreakpoint: this.mobileBreakpoint,
          nextIcon: this.nextIcon,
          prevIcon: this.prevIcon,
          showArrows: this.showArrows,
          value: this.internalValue,
        },
        on: {
          "call:slider": this.callSlider,
          change: (val) => {
            this.internalValue = val;
          },
        },
        ref: "items",
      };
      this.setTextColor(this.computedColor, data);
      this.setBackgroundColor(this.backgroundColor, data);
      return this.$createElement(ContextTabsBar, data, [
        this.genSlider(slider),
        items,
      ]);
    },
  },
});
