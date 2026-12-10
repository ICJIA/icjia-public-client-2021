const zlib = require("zlib");
const CompressionPlugin = require("compression-webpack-plugin");

module.exports = {
  publicPath: "/",
  productionSourceMap: false,
  chainWebpack(config) {
    config.plugin("CompressionPlugin").use(CompressionPlugin);
    // Unit tests (mocha): vuetify-loader puts ES imports of the Vuetify
    // components at the top of each template, after Babel has made the
    // template CommonJS for the tests; webpack then reads the file as an ES
    // module, finds no "render" export, and every component with a Vuetify
    // tag rendered nothing. The tests register Vuetify whole instead
    // (tests/unit/setup.js). The site's build is unchanged.
    if (process.env.NODE_ENV === "test") {
      config.plugins.delete("VuetifyLoaderPlugin");
      // The same trap for the generators' own .mjs files (the content golden
      // tests import generators/utils/Markdown.mjs): webpack reads .mjs as
      // strict ESM, Babel has made it CommonJS, and its exports came out empty.
      config.module
        .rule("generators-mjs")
        .test(/generators[\\/].*\.mjs$/)
        .type("javascript/auto");
      // And for nanoid 5: an ES-module-only package ("type": "module") that
      // transpileDependencies sends through Babel, so its inner imports were
      // left as runtime requires ("Cannot find module './url-alphabet'").
      config.module
        .rule("nanoid-esm")
        .test(/node_modules[\\/]nanoid[\\/].*\.js$/)
        .type("javascript/auto");
    }
  },

  pluginOptions: {
    lodash: {
      provide: false,
    },
    compression: {
      brotli: {
        filename: "[file].br[query]",
        algorithm: "brotliCompress",
        include: /\.(js|css|html|svg|json)(\?.*)?$/i,
        compressionOptions: {
          params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
          },
        },
        minRatio: 0.8,
      },
      gzip: {
        filename: "[file].gz[query]",
        algorithm: "gzip",
        include: /\.(js|css|html|svg|json)(\?.*)?$/i,
        minRatio: 0.8,
      },
    },
  },
  transpileDependencies: ["vuetify", "nanoid", "fuse.js"],
};
