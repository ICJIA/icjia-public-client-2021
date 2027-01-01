<template>
  <div>
    <!-- The name is the link to the biography (WCAG 2.4.4), and a click
         anywhere else on the card still opens it. The whole card was the
         link, so its name was the whole biography (up to 2,333 characters),
         with "(opens in new tab)" from a link in the text part way through;
         on the biography's own page it linked to itself. There, the card is
         not a link at all. The name used to be a focusable heading that ran a
         search; the search is the separate link after the card. -->
    <v-card
      elevation="1"
      class="mb-2 py-8 px-2 biography-card"
      :class="{ 'title-link-card hover': showName }"
      style="border: 1px solid #ddd"
      v-if="item"
      :color="color"
      :ripple="showName"
      @click.native="onCardClick"
    >
      <div class="d-flex flex-no-wrap">
        <v-avatar
          class="ma-3 hidden-sm-and-down"
          size="125"
          tile
          v-if="item.headshot && item.headshot.url"
        >
          <v-img
            :src="`https://agency5.icjia-api.cloud${item.headshot.formats.thumbnail.url}`"
            :lazy-src="`https://agency5.icjia-api.cloud${item.headshot.formats.thumbnail.url}`"
            :alt="item.fullName + ' headshot'"
          ></v-img>
        </v-avatar>
        <span>
          <h2
            v-if="showName"
            :id="item.slug ? `bio-${item.slug}` : undefined"
            class="text-h5 author-name hover ml-3"
            style="cursor: pointer"
          >
            <router-link :to="biographyPath" class="card-title-link"
              >{{ item.fullName }}<span v-if="item.suffix">,&nbsp;</span
              >{{ item.suffix }}</router-link
            >
          </h2>

          <v-card-subtitle style="margin-top: -10px">
            <span
              style="font-weight: 700"
              class=""
              v-if="item && item.unit && item.unit.title"
              >{{ item.unit.title }}&nbsp;|&nbsp;</span
            >

            <span style="font-weight: 700; color: #222" v-if="item.title"
              >{{ item.title }}
              <!-- <span v-if="item && item.affiliation === 'board'"> | </span> -->
            </span>
            <!-- <span
              v-if="item && item.affiliation === 'board'"
              style="font-weight: 700; color: #222"
            >
              ICJIA Board
            </span> -->
            <!-- <span
              v-if="item && item.affiliation === 'staff'"
              style="font-weight: 700; color: #222"
            >
              ICJIA Staff
            </span> -->
          </v-card-subtitle>
          <v-card-text
            class="text-left"
            v-if="item.body && item.body.length"
            v-html="render(item.body)"
          ></v-card-text>
        </span>
      </div>
    </v-card>
    <div v-if="item && showName" class="title-search title-search--card">
      <router-link :to="searchLink(item.fullName)"
        >Search ICJIA for {{ item.fullName }}</router-link
      >
    </div>
  </div>
</template>

<script>
import { renderToHtml } from "@/services/Markdown";
import { searchLocation } from "@/utils/search";
import { isClickOnLink } from "@/utils/focus";
export default {
  computed: {
    biographyPath() {
      return `/about/biographies/${this.item.slug}`;
    },
  },
  methods: {
    onCardClick(e) {
      if (!this.showName || isClickOnLink(e)) return;
      this.$router.push(this.biographyPath);
    },
    searchLink(name) {
      // Was: EventBus.$emit("search", { query: name }) — opened the modal.
      // Users asked to land on /search so they could see all hits for the
      // name, open a specific one in a new tab, and come back here.
      return searchLocation({ query: name, type: "general" });
    },
    render(content) {
      return renderToHtml(content);
    },
  },
  props: {
    item: {
      type: Object,
      default: () => {},
    },
    showName: {
      type: Boolean,
      default: true,
    },
    color: {
      type: String,
      default: "#fff",
    },
    showStaticSearch: {
      type: Boolean,
      default: false,
    },
    hideBiography: {
      type: Boolean,
      default: false,
    },
  },
};
</script>

<style>
.unit-title {
  text-decoration: underline;
}
.unit-title:hover {
  text-decoration: none;
  cursor: pointer;
}
/* A biography card is no longer a link; its text keeps the colours it had
   as one. */
.biography-card .v-card__text {
  color: #000 !important;
}
.biography-card .v-card__subtitle,
.biography-card .author-name,
.biography-card .author-name:hover {
  color: #222 !important;
}
/* Vuetify :to prop turns v-card into an <a> tag, causing text color
   to inherit from link styles (white/transparent on certain states).
   Force black text on biography cards in all states. */
a.v-card .v-card__text,
a.v-card:link .v-card__text,
a.v-card:visited .v-card__text,
a.v-card:hover .v-card__text,
a.v-card:active .v-card__text,
a.v-card:focus .v-card__text {
  color: #000 !important;
}
a.v-card .v-card__subtitle,
a.v-card:link .v-card__subtitle,
a.v-card:visited .v-card__subtitle,
a.v-card:hover .v-card__subtitle,
a.v-card:active .v-card__subtitle,
a.v-card:focus .v-card__subtitle {
  color: #222 !important;
}
a.v-card .author-name,
a.v-card:link .author-name,
a.v-card:visited .author-name,
a.v-card:hover .author-name,
a.v-card:active .author-name,
a.v-card:focus .author-name {
  color: #222 !important;
}
</style>
