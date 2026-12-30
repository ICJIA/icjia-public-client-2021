<template>
  <!-- eslint-disable vue/no-v-html -->
  <div>
    <v-img :height="splashHeight" :src="article.splash">
      <template #placeholder>
        <v-row class="fill-height" align="center" justify="center">
          <v-progress-circular indeterminate aria-label="Loading image" />
        </v-row>
      </template>
    </v-img>

    -
    <!-- <img
      :src="article.splash"
      style="width: 100%; object-fit: cover; height: 400px"
    /> -->

    <v-row no-gutters>
      <v-col md="4" lg="3" class="hidden-sm-and-down">
        <div
          class="article-toc text-center"
          :class="{ 'article-toc-sticky': isTOCSticky }"
        >
          <ArticleToc
            v-if="headings && headings.length"
            v-scroll="onScrollTOC"
            class="mb-12 text-left"
            :headings="headings"
            :active-heading="activeHeading"
          />

          <v-btn
            v-if="article.mainfile"
            class="article-download"
            @click="downloadHelper('main')"
            :aria-label="'Download ' + (article.mainfiletype || 'article')"
          >
            <template>{{ article.mainfiletype }}</template>
            <v-icon>mdi-download</v-icon>
          </v-btn>

          <v-btn
            v-if="article.extrafile"
            class="article-download"
            @click="downloadHelper('extra')"
            aria-label="Download appendix"
          >
            <template>{{ "appendix" }}</template>
            <v-icon>mdi-download</v-icon>
          </v-btn>
        </div>
      </v-col>

      <v-col id="article-content" class="pt-6 article-content" md="8" lg="9">
        <v-col cols="12" sm="10" lg="9" offset-sm="1" offset-md="0">
          <v-row align="center" justify="space-between" no-gutters>
            <div>
              <!-- <span class="font-lato text-uppercase">{{
                article.categories
              }}</span> -->
              <span v-if="item.categories && item.categories.length">
                <router-link
                  v-for="(category, index) in item.categories"
                  :key="index"
                  class="mr-1 category"
                  style="font-size: 14px; font-weight: 900"
                  :to="categorySearch(category)"
                  >{{ category.toUpperCase() }}</router-link
                >
              </span>

              <template v-if="article.tags">
                <span class="mx-2">|</span>

                <BasePropChip v-for="tag of article.tags" :key="tag">
                  <template>{{ tag }}</template>
                </BasePropChip>
              </template>
            </div>
          </v-row>

          <MarkerExternal v-if="article.external" />

          <h1 class="article-title">{{ article.title }}</h1>

          <div
            class="article-abstract my-6 px-5 py-5"
            style=""
            v-html="article.abstract"
          ></div>

          <div class="mb-4 text-uppercase font-oswald">
            <span v-for="(author, i) in article.authors" :key="i">
              <template v-if="i > 0">{{
                article.authors.length > i + 1 ? ", " : " and "
              }}</template>
              <!-- <a href="javascript:void(0);" @click="openSearch(author.title)">{{
                author.title
              }}</a> -->
              <router-link
                :to="'/search/' + author.title"
                class="article-author"
                >{{ author.title
                }}<span class="sr-only">
                  (search the site for this author)</span
                ></router-link
              >
            </span>

            <span v-if="article.date">
              <span class="mx-2">|</span>
              <template>{{ article.date }}</template>
            </span>

            <span class="mx-2">|</span>
            <v-btn icon class="article-print" @click="printArticle">
              <span class="sr-only">Print article</span>
              <v-icon>mdi-printer</v-icon>
            </v-btn>
          </div>

          <!-- The download buttons also live in the contents column, which
               is hidden below 960 px, where they were the page's only way to
               the PDF (WCAG 1.4.10). Below 960 px they show here instead. -->
          <div
            v-if="article.mainfile || article.extrafile"
            class="hidden-md-and-up mb-4"
          >
            <v-btn
              v-if="article.mainfile"
              class="article-download mr-2"
              @click="downloadHelper('main')"
              :aria-label="'Download ' + (article.mainfiletype || 'article')"
            >
              <template>{{ article.mainfiletype }}</template>
              <v-icon>mdi-download</v-icon>
            </v-btn>

            <v-btn
              v-if="article.extrafile"
              class="article-download"
              @click="downloadHelper('extra')"
              aria-label="Download appendix"
            >
              <template>{{ "appendix" }}</template>
              <v-icon>mdi-download</v-icon>
            </v-btn>
          </div>

          <v-divider></v-divider>

          <div
            v-scroll="onScroll"
            class="article-body"
            v-html="article.html"
            ref="main"
          />

          <div class="my-12">
            <BaseInfoBlock v-if="hasAuthorInfo" :large="true">
              <template #title>{{
                `About the author${article.authors.length > 1 ? "s" : ""}`
              }}</template>
              <template #text>
                <p
                  v-for="(author, i) in article.authors"
                  :key="`authorinfo${i}`"
                >
                  <template>{{ author.description }}</template>
                </p>
              </template>
            </BaseInfoBlock>

            <BaseInfoBlock v-if="article.funding" :large="true">
              <template #title>{{ "Funding acknowledgment" }}</template>
              <template #text>{{ article.funding }}</template>
            </BaseInfoBlock>

            <BaseInfoBlock v-if="article.citation" :large="true">
              <template #title>{{ "Suggested citation" }}</template>
              <template #text>
                <span v-html="article.citation"></span>
                <a
                  v-if="article.doi"
                  :href="article.doi"
                  target="_blank"
                  rel="noreferrer"
                >
                  <template>{{ ` ${article.doi}` }}</template>
                </a>
              </template>
            </BaseInfoBlock>

            <BaseInfoBlock v-if="hasRelated" :large="true">
              <template #title>{{ "Related contents" }}</template>
              <template #text>
                <ul>
                  <li v-for="(app, i) in article.apps" :key="`app${i}`">
                    <router-link :to="preview ? '' : `/apps/${app.slug}`">
                      <template>{{ `[APP] ${app.title}` }}</template>
                    </router-link>
                  </li>
                  <li
                    v-for="(dataset, i) in article.datasets"
                    :key="`dataset${i}`"
                  >
                    <router-link
                      :to="preview ? '' : `/datasets/${dataset.slug}`"
                    >
                      <template>{{ `[DATASET] ${dataset.title}` }}</template>
                    </router-link>
                  </li>
                </ul>
              </template>
            </BaseInfoBlock>
          </div>
        </v-col>
      </v-col>
    </v-row>
  </div>
</template>

<script>
import DOMPurify from "dompurify";
import { format } from "@/utils/itemFormatter";
import { createMarkdownUtils, initMarkdownIt } from "@/utils/markdownIt";
import { EventBus } from "@/event-bus";
import { goToSearch, searchLocation } from "@/utils/search";
import { moveFocusTo } from "@/utils/focus";
import { goToOptions } from "@/utils/motion";

export default {
  sync: false,
  watch: {
    // eslint-disable-next-line no-unused-vars
    $route(to, from) {
      console.log("article component here");
    },
  },
  props: {
    item: {
      type: Object,
      default() {
        return {
          abstract: null,
          apps: null,
          authors: null,
          categories: null,
          citation: null,
          datasets: null,
          date: null,
          doi: null,
          external: null,
          extrafile: null,
          funding: null,
          images: null,
          mainfile: null,
          mainfiletype: null,
          markdown: null,
          splash: null,
          tags: null,
          title: null,
        };
      },
    },
    downloader: {
      type: Function,
      default() {},
    },
    preview: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      activeHeading: "introduction",
      baseUrl: "localhost:8080/",
      isTOCSticky: false,
      markdownUtils: {},
      viewTitleHeight: 60 + 80,
    };
  },
  computed: {
    article() {
      return format(this.item);
    },

    hasAuthorInfo() {
      const { authors } = this.item;
      return authors.filter((el) => el.description).length > 0;
    },
    hasRelated() {
      const { apps, datasets } = this.item;
      return (apps && apps.length) || (datasets && datasets.length);
    },
    headings() {
      const { markdown } = this.item;
      const { parseHeadings } = this.markdownUtils;
      let headings = markdown && parseHeadings ? parseHeadings(markdown) : null;
      return headings;
    },

    splashHeight() {
      const { xs, sm } = this.$vuetify.breakpoint;

      if (xs) return 240;
      else if (sm) return 360;
      else return 650;
    },
  },
  created() {
    const md = initMarkdownIt();
    this.markdownUtils = createMarkdownUtils(md);
  },
  methods: {
    openSearch(item) {
      goToSearch(this.$router, { query: item });
    },
    // Categories are links to a search for the category (WCAG 2.1.1); they
    // used to be <span>s with a click handler.
    categorySearch(category) {
      return searchLocation({ query: category.toLowerCase() });
    },
    async downloadHelper(type) {
      await this.downloader(type);
    },
    onScroll(e) {
      if (typeof window === "undefined" || this.headings === null) return;

      const top = window.pageYOffset || e.target.scrollTop || 0;
      const headings = this.headings;

      if (headings.length && top === 0) {
        this.activeHeading = headings[0].id;
      } else {
        headings.forEach((heading) => {
          let elHeading = this.$el.querySelector(`#${heading.id}`);
          // A parsed heading may not yet be painted (markdown now renders
          // synchronously in created(), so scroll events can fire before the
          // body's heading elements exist). Skip until the element is present.
          if (!elHeading) return;
          let rect = elHeading.getBoundingClientRect();
          if (rect.top < 181 && this.activeHeading !== heading.id) {
            this.activeHeading = heading.id;
          }
        });
      }
    },
    onScrollTOC(e) {
      if (typeof window === "undefined") return;
      const top = window.pageYOffset || e.target.scrollTop || 0;
      const threshold = this.splashHeight + this.viewTitleHeight + 20;

      this.isTOCSticky = top > threshold;
    },
    printArticle() {
      const fonts =
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Gentium+Book+Basic&amp;display=swap">' +
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Lato:300,400&display=swap">' +
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Oswald&display=swap">';
      const nodes = document.querySelectorAll('link[rel="stylesheet"], style');
      const style = Array.from(nodes)
        .map((el) => el.outerHTML)
        .join("");
      const content = document.getElementById("article-content").innerHTML;
      this.printWindow({ head: fonts + style, body: content });
    },
    printWindow({ head, body }) {
      const win = window.open("", "");
      const doc = win.document;
      doc.open();
      const headEl = doc.createElement("head");
      headEl.innerHTML = DOMPurify.sanitize(head, {
        ALLOWED_TAGS: ["link", "style"],
        ALLOWED_ATTR: ["rel", "href", "type", "media"],
      });
      const bodyEl = doc.createElement("body");
      const appDiv = doc.createElement("div");
      appDiv.id = "app";
      appDiv.className = "v-application";
      const articleDiv = doc.createElement("div");
      articleDiv.id = "article-view";
      articleDiv.innerHTML = DOMPurify.sanitize(body, {
        ADD_TAGS: ["figure", "figcaption", "iframe"],
        ADD_ATTR: [
          "target",
          "id",
          "class",
          "tabindex",
          "aria-label",
          "aria-hidden",
          "role",
          "colspan",
          "rowspan",
        ],
      });
      appDiv.appendChild(articleDiv);
      bodyEl.appendChild(appDiv);
      doc.documentElement.appendChild(headEl);
      doc.documentElement.appendChild(bodyEl);
      doc.close();
      win.focus();
      win.print();
    },
  },
  beforeDestroy() {
    if (this._footnoteClickHandler) {
      this._footnoteNodes.forEach((el) =>
        el.removeEventListener("click", this._footnoteClickHandler)
      );
      this._footnoteNodes = [];
      this._footnoteClickHandler = null;
    }
  },
  async mounted() {
    EventBus.$emit("context-label", this.item.title);
    await this.$nextTick(() => {
      // Footnote references and back-links scroll to their target and move
      // keyboard focus there, so the next Tab continues from the footnote or
      // the reference instead of jumping back (WCAG 2.4.3). The default jump
      // is prevented: in this app a hash change is a route change. The
      // target lands 9 px below the fixed header and the context bar, as the
      // contents entries' sections do; with the old offset it stopped 21 px
      // under the context bar. The page jumps there when reduced motion is
      // requested.
      this._footnoteClickHandler = (e) => {
        e.preventDefault();
        const hash = (e.currentTarget.getAttribute("href") || "").split("#");
        const target = document.getElementById(decodeURIComponent(hash.pop()));
        if (!target) return;
        this.$vuetify.goTo(target, goToOptions({ offset: 80 }));
        moveFocusTo(target);
      };
      this._footnoteNodes = Array.from(
        this.$el.querySelectorAll('[id*="fnref"], .footnote-backref')
      );
      this._footnoteNodes.forEach((el) =>
        el.addEventListener("click", this._footnoteClickHandler)
      );
    });
  },
};
</script>

<style>
/* An author's name is one box, which moves to the next line whole. At 375 px
   a name that did not fit at the end of a line ("Tyler Marcheschi", "Jessica
   Reichert") broke across two lines, and the box around it took in the name
   before it or the print button. */
.article-author {
  display: inline-block;
}
.article-figure {
  margin-left: auto !important;
  margin-right: auto !important;
  text-align: center !important;
  padding: 24px 12px !important;
}
</style>
