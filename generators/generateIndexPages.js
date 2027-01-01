/* eslint-disable no-unused-vars */
const fs = require("fs");
const jsonfile = require("jsonfile");
const _ = require("lodash");
const { createApiClient } = require("./apiClient");
const { pagePath } = require("./movedPages");
// const { apiBaseURL } = require("./src/config");

const query = `query {
 pages {
    id: documentId
    title
    created_at: createdAt
    updated_at: updatedAt
    slug
    summary
    category
    searchMeta
    published_at: publishedAt
    hideFromSearch
    tags {
      title
      slug
    }
    
    splash {
      name
      caption
      alternativeText
      url
      formats
    }
  }
}`;

const getUnifiedTags = function (content) {
  content.forEach((item) => {
    if (item.tagsAlt && item.tagsAlt.length) return content;
    if (item.tags && item.tags.length > 0) {
      let tagArray = [];
      const tagValues = Object.values(item.tags);
      tagValues.forEach((t) => {
        tagArray.push(t.title);
      });
      // console.log(tagArray);
      item.tagsAlt = item.tags;
      item.tags = tagArray;
    }
  });
  //console.log(content);
  return content;
};

const api = createApiClient("https://agency5.icjia-api.cloud");
api
  .postWithRetry("/graphql", { query })
  .then((res) => {
    let pages = res.data.data.pages;
    pages.forEach((page) => {
      if (page.category === "informationSystems") {
        page.category = "information-systems";
      }
      if (page.category === "innovationAndDigitalServices") {
        page.category = "innovation-and-digital-services";
      }
    });
    pages = pages.filter((page) => {
      return !page.hideFromSearch;
    });
    //console.log(pages);
    pages = getUnifiedTags(pages);
    pages = pages.map((p) => {
      let imagePath;
      if (p.splash) {
        imagePath = `https://agency5.icjia-api.cloud${p.splash.url}`;
      } else {
        imagePath = null;
      }
      let obj = {
        ...p,
        altTitle: p.title.toLowerCase(),
        fullPath: pagePath(p),
        imagePath,
        contentType: "page",
      };
      return obj;
    });

    let content = [...pages];
    content = _.orderBy(content, ["date"], ["desc"]);

    const dirpath = "./public/api";
    if (!fs.existsSync(dirpath)) fs.mkdirSync(dirpath);

    jsonfile.writeFile(`./public/api/pages.json`, content, function (err) {
      if (err) console.error(err);
      console.log(`Created: ./public/api/pages.json`);
    });
  })
  .catch((err) => console.error(err));
