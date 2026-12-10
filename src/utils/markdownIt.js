// Hub article helpers. Articles render through src/services/Markdown.js
// (renderToHtml); this markdown-it is used only to find an article's h2
// headings (ArticleView.vue's table of contents). Its renderMarkdown, unused,
// was removed in v1.5.161.
export { createMarkdownUtils, initMarkdownIt };

const createMarkdownUtils = (md) => ({
  addImages(images, markdown) {
    return `${markdown}${images
      .map((i) => `\n\n[${i.title}]: ${i.src}`)
      .join("\n")}`;
  },
  parseHeadings(markdown) {
    return new DOMParser()
      .parseFromString(md.render(markdown), "text/html")
      .querySelectorAll("h2");
  },
});

const initMarkdownIt = () =>
  require("markdown-it")(mdOpts)
    .use(require("markdown-it-anchor").default, mdAnchorOpts)
    .use(require("markdown-it-footnote"))
    .use(require("markdown-it-link-attributes"), mdLinkAttrOpts)
    .use(require("markdown-it-multimd-table"), mdMultimdTableOpts)
    .use(require("@/utils/footnoteBackref").nameFootnoteBackrefs)
    .use(require("@/utils/linkifyFullStop").linkifyFullStop);

const mdOpts = {
  html: true,
  linkify: true,
  typographer: true,
};

const mdAnchorOpts = {
  level: 2,
  slugify: (s) =>
    String(s)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9-_]/g, ""),
};

const mdLinkAttrOpts = {
  attrs: {
    target: "_blank",
    rel: "noopener noreferrer",
  },
};

const mdMultimdTableOpts = {
  multiline: true,
  enableRowspan: true,
};
