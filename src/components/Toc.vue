<template>
  <div
    class="toc"
    :class="{
      'pl-2': $vuetify.breakpoint.xs || $vuetify.breakpoint.xs,
      'pl-10':
        $vuetify.breakpoint.md ||
        $vuetify.breakpoint.lg ||
        $vuetify.breakpoint.xl,
      shaded: $vuetify.breakpoint.xs || $vuetify.breakpoint.xs,
    }"
    style=""
  >
    <!-- A heading is not a control (WCAG 2.1.1, 4.1.2): a click on it
         scrolled to the top of the page, which a keyboard could not do. -->
    <h3
      style="
        margin-left: -3px;
        font-weight: bold;
        font-size: inherit;
        margin-top: 0;
      "
      ref="anchor"
      class="mb-4"
      v-if="tocHeading.length"
    >
      {{ tocHeading | upperCase }}
    </h3>
    <div class="divider" v-if="toc.length">
      <ul class="toc-list">
        <!-- Each entry is a real link to its section (WCAG 2.1.1); it used to
             be an <li> with a click handler, which a keyboard cannot reach.
             The href carries the page's path because index.html sets
             <base href="/">, which would resolve a bare "#id" to the home
             page. -->
        <li v-for="(item, index) in toc" :key="index" class="tocListItem">
          <a
            :href="`${$route.path}#${item.id}`"
            class="toc-link"
            @click.prevent="scrollTo(item.id)"
            ><span :id="`scrollTo-${item.id}`" class="tocItem">{{
              item.text
            }}</span></a
          >
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import { moveFocusTo } from "@/utils/focus";
import { goToOptions } from "@/utils/motion";
import { EventBus } from "@/event-bus";
export default {
  data() {
    return {
      toc: [],
    };
  },
  props: {
    scrollOffset: {
      type: Number,
      default: 100,
    },
    selector: {
      type: String,
      default: "#scrollArea",
    },
    tocHeading: {
      type: String,
      default: "CONTENTS",
    },
    top: {
      type: String,
      default: "#baseContentTop",
    },
    mini: {
      type: Boolean,
      default: false,
    },
  },
  methods: {
    // Scroll to the section and move keyboard focus to its heading, so the
    // next Tab continues from the section and not from the table of contents
    // (WCAG 2.4.3). The link's default jump is prevented: in this app a hash
    // change is a route change, which would re-render the page. The heading
    // lands below the fixed header and the context bar; the page jumps
    // there when reduced motion is requested.
    scrollTo(id) {
      const target = id && document.getElementById(id);
      if (!target) return;
      this.$vuetify.goTo(target, goToOptions({ offset: 88 }));
      moveFocusTo(target);
    },
    // The page's sections: not the notice at its foot, nor the names in a
    // list of people.
    headings() {
      return Array.from(document.querySelectorAll("h2")).filter(
        (h2) => !h2.closest("#disclaimer, [data-not-in-contents]")
      );
    },
    setToc() {
      this.$nextTick(() => {
        this.toc = this.headings().map((h2) => ({
          text: h2.innerText,
          id: h2.id,
        }));
        this.sections = {};
        this.headings().forEach((h2) => {
          this.sections[h2.id] = h2.offsetTop;
        });
      });
    },
  },
  async mounted() {
    // Parts of the page whose code arrives later (its attachments, the boxes
    // at its foot) have headings too: read them again once all has loaded.
    if (document.readyState !== "complete")
      window.addEventListener("load", this.setToc, { once: true });
    EventBus.$on("content-changed", this.setToc);
    this.sections = {};
    await this.setToc();
    if (this.$refs["anchor"]) {
      var i = 0;
      this.$refs["anchor"].classList.add("visible");

      window.onscroll = () => {
        var scrollPosition =
          document.documentElement.scrollTop || document.body.scrollTop;
        scrollPosition = scrollPosition + this.scrollOffset + 35;
        const tocItems = document.querySelectorAll(".tocItem");
        //console.log(scrollPosition);
        if (scrollPosition < 150) {
          tocItems.forEach((toc) => {
            toc.classList.remove("visible");
          });
          this.$refs["anchor"].classList.add("visible");
        } else {
          this.$refs["anchor"].classList.remove("visible");
        }
        //console.log(scrollPosition);
        for (i in this.sections) {
          if (this.sections[i] <= scrollPosition) {
            const sectionItem = document.getElementById(`scrollTo-${i}`);
            if (!sectionItem) continue;

            tocItems.forEach((toc) => {
              toc.classList.remove("visible");
            });
            sectionItem.classList.add("visible");
          }
        }
      };
    }
  },
  beforeDestroy() {
    window.removeEventListener("load", this.setToc);
    EventBus.$off("content-changed", this.setToc);
    window.onscroll = () => {};
  },
};
</script>

<style>
.divider {
  border-left: 1px solid #ccc;
}

.visible {
  color: #0d4474;
  font-weight: bold;
}
.anchor {
  padding: 2px 5px 2px 5px;
}
.anchor:hover {
  color: #0d4474;
  background: #eee;
}

.shaded {
  background: #eee;
  padding: 15px;
  margin-bottom: 25px;
}

.toc {
  position: -webkit-sticky !important;
  position: sticky !important;
  top: 185px !important;
  font-size: 20px;
}

ul.toc-list {
  list-style-type: none;
}

ul.toc-list li {
  color: #000;

  padding: 2px 5px 2px 5px;
  cursor: pointer;
  margin-bottom: 3px;
  font-size: 14px;
}

ul.toc-list li:hover {
  color: #000;
  background: #eee;
}

/* The link fills its list item, so the whole row stays clickable, and keeps
   the entry's own look. */
ul.toc-list a.toc-link,
ul.toc-list a.toc-link:hover {
  display: block;
  margin: -2px -5px;
  padding: 2px 5px;
  color: inherit !important;
  font-weight: inherit;
  text-decoration: none;
}

.tocListItem {
  margin-left: -20px !important;
}

/* .tocItem {
} */
@media only screen and (max-width: 1024px) {
  /* .divider {
    border-left: 0px solid #ccc;
  } */

  /* Dark text on a mid grey that still shows against the shaded phone panel
     (#eee): #000 is 15.46:1 on #ddd and the current entry (#0d4474) 7.38:1.
     White on #aaa was 2.32:1 (WCAG 1.4.3). */
  ul.toc-list li:hover {
    color: #000;
    background: #ddd;
  }
}
</style>
