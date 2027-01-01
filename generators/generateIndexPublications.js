/* eslint-disable no-unused-vars */
const fs = require("fs");
const jsonfile = require("jsonfile");
const _ = require("lodash");
const { createApiClient } = require("./apiClient");
const { fetchAll } = require("../src/utils/strapiRest");
// const { apiBaseURL } = require("./src/config");
const allowedHost = "https://icjia.illinois.gov/researchhub";

const api = createApiClient("https://agency5.icjia-api.cloud");

const init = async () => {
  let pubArray = await fetchAll(
    api.getWithRetry,
    "https://agency5.icjia-api.cloud",
    "publications"
  );
  pubArray = _.uniqBy(pubArray, "id");
  let publications = pubArray.map((p) => {
    let obj = {
      ...p,
      altTitle: p.title.toLowerCase(),
      localArticlePath:
        p.articleURL && p.articleURL.includes(allowedHost)
          ? p.articleURL.replace("https://icjia.illinois.gov", "")
          : null,
      fullPath: `/about/publications/${p.slug}/`,
      contentType: "publication",
    };
    return obj;
  });
  let content = [...publications];
  content = _.orderBy(content, ["publicationDate"], ["desc"]);

  const dirpath = "./public/api";
  if (!fs.existsSync(dirpath)) fs.mkdirSync(dirpath);
  jsonfile.writeFile(`./public/api/publications.json`, content, function (err) {
    if (err) console.error(err);
    console.log(`Created: ./public/api/publications.json`);
  });
};

init();
