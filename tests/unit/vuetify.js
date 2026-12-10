// Vuetify's components are registered whole for the unit tests: the build of
// the tests leaves out vuetify-loader, which imports them one by one in the
// site's build (see vue.config.js). Included in the test bundle (mochapack
// --include), so it registers them on the same Vue the components use.
import Vue from "vue";
import Vuetify from "vuetify";

Vue.use(Vuetify);
