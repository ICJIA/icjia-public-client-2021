<template>
  <div v-if="item">
    <v-alert
      v-model="alert"
      :color="item.bannerColor"
      :dark="item.whiteText"
      :dismissible="item.dismissable ? true : false"
    >
      <span v-html="safeText" class="banner-text"></span>
    </v-alert>
  </div>
</template>

<script>
import DOMPurify from "dompurify";
import { renderToHtml } from "@/services/Markdown";
export default {
  data() {
    return {
      alert: true,
    };
  },
  computed: {
    // CMS text goes through DOMPurify like every other CMS HTML on the site.
    safeText() {
      return DOMPurify.sanitize((this.item && this.item.bannerText) || "");
    },
  },
  methods: {
    render(content) {
      return renderToHtml(content);
    },
  },
  props: {
    item: {
      type: Object,
      default: () => {},
    },
  },
};
</script>

<style scoped>
* >>> .banner-text a {
  color: #fff;
}

* >>> .banner-text a:hover {
  color: #fff !important;
}
</style>
