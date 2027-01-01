const fs = require("fs");
const { createApiClient } = require("./apiClient");

// const { apiBaseURL } = require("./src/config");
const dirpath = "./public/images";

const query = `query {
  apps (filters: { itemStatus: { eq: "published" } }) {
    _id: documentId
    image
  }
  articles (filters: { itemStatus: { eq: "published" } }) {
    _id: documentId
    splash
  }
}`;

const writeImages = (items, attrs) =>
  items.forEach((item) => attrs.forEach((attr) => writeImage(item, attr)));

const writeImage = (item, attr) => {
  const base64 = item[attr];
  // A record can be published with no picture: the "Illinois Homicide
  // Reporting" app has had image: null since 21 Sept 2026. Reading it threw,
  // which ended the run before the articles, so no article splash was written
  // and every card on /researchhub/articles/ showed the ICJIA default.
  if (typeof base64 !== "string" || !base64.startsWith("data:image/")) {
    console.log(`No ${attr} for ${item._id}: skipped`);
    return;
  }
  const data = base64.split(";base64,").pop();
  const ext = base64.split("data:image/")[1].split(";")[0];
  const path = `${dirpath}/${item._id}-${attr}.${ext}`;

  fs.writeFile(path, data, "base64", (err) => {
    if (err) throw err;
  });
  console.log(path);
};

module.exports = { writeImages };

if (require.main === module) {
  if (!fs.existsSync(dirpath)) {
    fs.mkdirSync(dirpath);
  } else {
    fs.rm("public/images", { recursive: true }, (err) => {
      if (err) {
        throw err;
      }
      console.log(`./public/images is deleted!`);
      fs.mkdirSync(dirpath);
      console.log(`./public/images is created!`);
    });
  }

  const api = createApiClient("https://researchhub5.icjia-api.cloud");
  api
    .postWithRetry("/graphql", { query })
    .then((res) => {
      writeImages(res.data.data.apps, ["image"]);
      writeImages(res.data.data.articles, ["splash"]);
    })
    .catch((err) => console.error(err));
}
