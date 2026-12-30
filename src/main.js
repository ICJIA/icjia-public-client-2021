/* eslint-disable no-unused-vars */
import Vue from "vue";
import App from "./App.vue";
import router from "./router";
import store from "./store";
import vuetify from "./plugins/vuetify";
import gqlShim from "@/mixins/apollo-shim";
import "@/assets/app.css";
import "@/assets/github-markdown.css";
import "@/components/_globals";
import "@/components/Hub/_hub";
import "@/filters";
import "@/assets/hub.css";
import config from "@/config/config.json";
// import "material-design-icons-iconfont/dist/material-design-icons.css";
// import Masonry from "masonry-layout";
import NProgress from "@/services/Progress";
// import axios from "axios";
// import Fuse from "fuse.js";
import VueGtag from "vue-gtag";

// ── Content pipeline: auto-sanitize all CMS content before display ──
import { sanitizeContent, sanitizeText } from "@/utils/contentSanitizer";

// Global mixin: every component gets sanitize() for use in templates/methods
Vue.mixin({
  methods: {
    sanitize: sanitizeText,
  },
});

// GraphQL shim: reads `apollo: {}` option blocks on components and
// dispatches queries through @/gql-client (fetch-based). Replaces
// vue-apollo without any changes to the 41 consumer components.
Vue.mixin(gqlShim);

// Override v-html to auto-run content through the sanitizer pipeline.
// Any v-html="expr" will sanitize the value before inserting into the DOM.
Vue.directive("html", {
  bind(el, binding) {
    el.innerHTML = sanitizeContent(binding.value || "");
  },
  update(el, binding) {
    if (binding.value !== binding.oldValue) {
      el.innerHTML = sanitizeContent(binding.value || "");
    }
  },
});

Vue.config.productionTip = false;
NProgress.start();
// Set up app wide read-only configs and install as plugin
import { myApp } from "./services/AppInit";
myApp.install = function () {
  Object.defineProperty(Vue.prototype, "$myApp", {
    get() {
      return myApp;
    },
  });
};

//TODO: scaffold this for future config from remote API instead of local json
//
// (async function () {
//   let configs = await require("./services/Configs");
//   //console.log(configs.data.message);
//   const fuse = new Fuse(configs.data.message, config.search.site);
//   myApp.fuse = fuse;
// })();

Vue.use(myApp);
console.log("App initialized.");

import VueMeta from "vue-meta";
Vue.use(VueMeta, {
  // optional pluginOptions
  refreshOnceOnNavigation: true,
});

// import LoadScript from "vue-plugin-load-script";
// Vue.use(LoadScript);

// Vue.use(
//   VueGtag,
//   {
//     config: { id: "G-LJP4M9Y8B0" },
//     pageTrackerTemplate(to) {
//       //console.log(to);
//       return {
//         page_title: to.path,
//         page_path: to.path,
//       };
//     },
//   },
//   router
// );

const app = new Vue({
  router,
  store,
  vuetify,
  render: (h) => h(App),
});
// Drawn once the first page's own code has arrived, so that the first render
// has the page in it and not an empty frame (v1.5.182). The second function is
// for a page whose code could not be loaded or whose address leads elsewhere.
const draw = () => app.$mount("#app");
router.onReady(draw, draw);

NProgress.done();
