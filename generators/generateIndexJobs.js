/* eslint-disable no-unused-vars */
const fs = require("fs");
const { createApiClient } = require("./apiClient");
const jsonfile = require("jsonfile");
const _ = require("lodash");
// const { apiBaseURL } = require("./src/config");

const query = `query {
 jobs {
    title
    id: documentId
    start
    end
    slug
    summary
    searchMeta
    published_at: publishedAt
    tags {
      title
      slug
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
api.postWithRetry("/graphql", { query })
  .then((res) => {
    let jobs = res.data.data.jobs;
    jobs = getUnifiedTags(jobs);
    jobs = jobs.map((e) => ({
      ...e,
      fullPath: `/about/employment/${e.slug}/`,
      altTitle: e.title.toLowerCase(),
      imagePath: null,
      contentType: "employment",
      searchMeta:
        e.searchMeta && e.searchMeta.length
          ? e.searchMeta + " jobs help wanted "
          : " jobs help wanted ",
    }));

    let content = [...jobs];
    content = _.orderBy(content, ["end"], ["desc"]);

    const dirpath = "./public/api";
    if (!fs.existsSync(dirpath)) fs.mkdirSync(dirpath);

    jsonfile.writeFile(`./public/api/jobs.json`, content, function (err) {
      if (err) console.error(err);
      console.log(`Created: ./public/api/jobs.json`);
    });
  })
  .catch((err) => console.error(err));
