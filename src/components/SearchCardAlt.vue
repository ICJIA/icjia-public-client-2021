<template>
  <div>
    <!-- The title is the card's link (WCAG 2.1.1, 4.1.2). The card used to be
         a focusable <div> with a click handler that ignored Enter. A click
         anywhere else on the card still opens the page; the author, unit and
         tag controls stay outside the link. One report is often an article, a
         publication and a news item, with one title: the link says which it
         opens (WCAG 2.4.4). -->
    <v-card
      elevation="1"
      color="#fff"
      @click.native="onCardClick"
      ripple
      class="hover px-4 py-3 mb-2 card title-link-card"
      v-if="item"
    >
      <div style="font-size: 14px">
        <!-- ------------------------------------------------
           News 
        -----------------------------------------------  -->
        <div v-if="item.contentType === 'news'">
          <div>
            <span style="font-weight: 700">{{
              getProperCategory(
                $myApp.config.maps.news,
                item.category
              ).toUpperCase()
            }}</span>
            | {{ item.publicationDate | format }}
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
              ><span class="sr-only"> (news)</span></router-link
            >
          </h3>
        </div>
        <!-- ------------------------------------------------
           Hub Articles 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'article'">
          <div>
            <span style="font-weight: 700">
              {{ item.contentType.toUpperCase() }}
            </span>
            | {{ item.date | format }}
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
              ><span class="sr-only"> (article)</span></router-link
            >
          </h3>
          <div v-if="item.authors" class="mt-1">
            <span
              style="font-size: 12px"
              v-for="(author, index) in item.authors"
              :key="index"
            >
              <span
                @click.stop.prevent="search(author.title)"
                @keydown.enter.stop.prevent="search(author.title)"
                role="button"
                tabindex="0"
                class="author"
                >{{ author.title }}</span
              >
              <span v-if="index < item.authors.length - 2">, </span>
              <span v-if="index === item.authors.length - 2"> and </span>
            </span>
          </div>
        </div>
        <!-- ------------------------------------------------
           Biographies 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'biography'">
          <!-- <div>
            <span style="font-weight: 700">
              {{ item.contentType.toUpperCase() }}
            </span>
          </div> -->

          <div v-if="item.fullName" class="mt-1">
            <h3 style="font-size: 16px; font-weight: bold; margin: 0" class="">
              <router-link :to="item.fullPath" class="card-title-link"
                ><span v-html="item.fullName"></span
              ></router-link>
            </h3>

            <div v-if="item.position">
              <span
                v-if="item.unit && item.unit.title"
                style="font-weight: 700"
                @click.stop.prevent="search(item.unit.title)"
                @keydown.enter.stop.prevent="search(item.unit.title)"
                role="button"
                tabindex="0"
              >
                {{ item.unit.title }}&nbsp;|&nbsp;
              </span>
              <span
                style="font-size: 14px"
                class=""
                v-html="item.position"
              ></span>
            </div>
          </div>
        </div>
        <!-- ------------------------------------------------
           Publications 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'publication'">
          <div>
            <span style="font-weight: 700">
              {{ item.contentType.toUpperCase() }}
            </span>
            | {{ item.publicationDate | format }}
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
              ><span class="sr-only">
                (publication, {{ item.publicationDate | format }})</span
              ></router-link
            >
          </h3>
        </div>
        <!-- ------------------------------------------------
           Events 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'event'">
          <div>
            <span style="font-weight: 700">
              {{ item.category.toUpperCase() }}
              {{ item.contentType.toUpperCase() }}
            </span>
            | {{ item.start | dateFormatFull }}
            {{ getEndText(item.start, item.end, item.timed) }}
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
            ></router-link>
          </h3>
        </div>

        <!-- ------------------------------------------------
           Meetings 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'meeting'">
          <div>
            <span style="font-weight: 700"
              >{{
                getProperCategory(
                  $myApp.config.maps.meetings,
                  item.category
                ).toUpperCase()
              }}
              MEETING</span
            >
            | {{ item.start | dateFormatFull }}
            {{ getEndText(item.start, item.end, true) }}
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
            ></router-link>
          </h3>
        </div>
        <!-- ------------------------------------------------
           Funding 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'funding'">
          <div>
            <span style="font-weight: 700">
              {{ item.contentType.toUpperCase() }}
            </span>
            | {{ item.start | dateFormatFull }} to
            {{ item.end | dateFormatFull }}
            &nbsp;
            <v-chip
              dark
              x-small
              v-if="isItExpired(item.end)"
              color="grey darken-2"
              >Expired</v-chip
            >
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
            ></router-link>
          </h3>
        </div>
        <!-- ------------------------------------------------
           Page 
        -----------------------------------------------  -->
        <div v-else-if="item.contentType === 'page'">
          <div class="d-flex">
            <span style="font-weight: 700">
              {{ item.contentType.toUpperCase() }}
            </span>
            <v-spacer></v-spacer>
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
            v-if="item.title"
          >
            <router-link :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
            ></router-link>
          </h3>
        </div>
        <!-- ------------------------------------------------
           Default 
        -----------------------------------------------  -->
        <div v-else>
          <div>
            <span style="font-weight: 700">
              {{ item.contentType.toUpperCase() }}
            </span>
          </div>
          <h3
            style="font-size: 16px; font-weight: bold; margin: 0"
            class="mt-2"
            v-if="item.title"
          >
            <a
              v-if="isExternal"
              :href="item.fullPath"
              target="_blank"
              rel="noopener noreferrer"
              class="card-title-link"
              ><span v-html="item.title"></span
              ><v-icon small right color="black" aria-hidden="true"
                >mdi-open-in-new</v-icon
              ><span class="sr-only"> (opens in a new tab)</span></a
            >
            <router-link v-else :to="item.fullPath" class="card-title-link"
              ><span v-html="item.title"></span
            ></router-link>
          </h3>
        </div>
      </div>
      <v-card-text
        v-if="item.abstract"
        v-html="render(item.abstract)"
      ></v-card-text>
      <v-card-text
        v-else-if="item.summary"
        v-html="render(item.summary)"
      ></v-card-text>
      <v-card-text v-else></v-card-text>
      <div class="pl-2 pb-3" style="margin-top: -15px">
        <template v-if="item.tags">
          <BasePropChip v-for="tag of item.tags" :key="tag" class="mt-1">
            <template>{{ tag }}</template>
          </BasePropChip>
        </template>
      </div>
      <!-- <span style="font-weight: 400; font-size: 12px" v-if="item.updated_at">
        Last updated: {{ item.updated_at | format }}
      </span> -->
    </v-card>
  </div>
</template>

<script>
import { isPastLastDay } from "@/utils/ended";
/* eslint-disable no-unused-vars */
import { EventBus } from "@/event-bus";
import { goToSearch, openInNewTab } from "@/utils/search";
import { isClickOnLink } from "@/utils/focus";
import { goToOptions } from "@/utils/motion";
import { getProperCategory } from "@/utils/content";
import DOMPurify from "dompurify";
import { renderToHtml } from "@/services/Markdown";
import dayjs from "@/plugins/dayjs";
import _ from "lodash";

export default {
  data() {
    return {
      getProperCategory,
    };
  },
  computed: {
    // A record for another site (the Partners menu's links) carries its whole
    // address, and opens in a new tab.
    isExternal() {
      return /^https?:\/\//i.test((this.item && this.item.fullPath) || "");
    },
  },
  methods: {
    // Funding is open through its last day, to midnight in Chicago
    // (utils/ended.js). This read the date as a moment, the evening before.
    isItExpired(lastDay) {
      return isPastLastDay(lastDay);
    },
    getStartText(eventStart) {
      let start = dayjs(eventStart);
      return `${start.format("dddd, MMM DD, YYYY")}`;
    },
    getEndText(eventStart, eventEnd, eventTimed) {
      let start = dayjs(eventStart);
      let end = dayjs(eventEnd);
      let days = end.diff(start, "days");
      let hours = end.diff(start, "hours");
      if (!eventTimed) {
        return ` | All Day`;
      }
      if (days > 0) {
        return ` to ${end.format("dddd, MMM DD, YYYY")}`;
      } else {
        return ` | ${start.format("hh:mm A")} to ${end.format("hh:mm A")}`;
      }
    },
    render(content) {
      return renderToHtml(content);
    },
    truncate(string, maxWords = 50) {
      var strippedString = string.trim();
      var array = strippedString.split(" ");
      var wordCount = array.length;
      string = array.splice(0, maxWords).join(" ");

      if (wordCount > maxWords) {
        string += "...";
      }

      return string;
    },

    search(name) {
      goToSearch(this.$router, { query: name, type: "general" });
    },

    goToExternal(url) {
      //
      if (url.indexOf("://") > 0 || url.indexOf("//") === 0) {
        window.open(url, "_blank", "noopener,noreferrer");
        console.log("absolute: ", url);
      } else {
        this.$router.push(url);
        console.log("relative: ", url);
      }
    },
    download(result) {
      let download = `${result.path}`;
      console.log("download: ", download);
      //console.log("ext: ", result.ext);
      if (download.includes("pdf")) {
        window.open(download, "_blank", "noopener,noreferrer");
      } else {
        location.href = download;
      }
    },
    displayExtension(item) {
      if (!item.ext) return;
      const cleanExt = DOMPurify.sanitize(item.ext).replace(
        /(<([^>]+)>)/gi,
        ""
      );
      return cleanExt.substring(1);
    },
    onCardClick(e) {
      if (isClickOnLink(e)) return;
      this.route(this.item.fullPath);
    },
    route(path) {
      // Mirror SearchCard: when rendered on the static /search page, open
      // the hit in a new tab so users keep their result list. When used
      // inside the modal, keep the legacy same-tab + close-modal behavior.
      if (this.isStatic || this.isExternal) {
        openInNewTab(path);
        return;
      }
      EventBus.$emit("closeSearch");
      this.$router.push(path).catch(() => {
        this.$vuetify.goTo(0, goToOptions());
      });
    },
  },
  props: {
    item: {
      type: Object,
      default: () => {},
    },
    isStatic: {
      type: Boolean,
      default: false,
    },
  },
};
</script>

<style lang="scss" scoped></style>
