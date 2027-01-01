/* eslint-disable no-unused-vars */
/* https://github.com/jpmonette/feed */

import { Feed } from "feed";
import axios from "axios";
import fs from "fs-extra";
import { renderToHtml } from "./utils/Markdown.mjs";
import {
  plainTitle,
  newestItems,
  campaignLink,
  copyrightLine,
} from "./utils/feedItems.js";
import { fetchAll } from "../src/utils/strapiRest.js";
const config = JSON.parse(fs.readFileSync("./src/config/config.json"));

let feed = new Feed({
  title: "ICJIA News and Information Feed",
  description: "This is ICJIA's RSS news and information feed.",
  id: config.api.baseClient + "/",
  link: config.api.baseClient + "/",
  language: "en", // optional, used only in RSS 2.0, possible values: http://www.w3.org/TR/REC-html40/struct/dirlang.html#langcodes
  image: `${config.api.baseClient}/icjia-logo.png`,
  favicon: `${config.api.baseClient}/favicon.ico`,
  copyright: copyrightLine(),
  updated: new Date(), // optional, default = today
  generator: "Feed for Node.js", // optional, default = 'Feed for Node.js'
  feedLinks: {
    // The RSS file names itself (atom:link rel="self"), as the W3C validator
    // recommends.
    rss: config.api.baseClient + "/news-rss2.xml",
    json: config.api.baseClient + "/news-json1.json",
    atom: config.api.baseClient + "/news-atom.xml",
  },
  author: {
    name: "Illinois Criminal Justice Information Authority",
    email: "cja.info@illinois.gov",
    link: config.api.baseClient + "/",
  },
});

const init = async () => {
  const posts = await fetchAll(axios.get, config.api.base, "posts");
  const generateFullContent = (item) => {
    const body = renderToHtml(item.body);
    // iterate through attachments
    let attachments = "";
    if (item.attachments && item.attachments.length) {
      attachments = "<div><h2>Attachments</h2><ul>";
      item.attachments.forEach((attachment) => {
        let attachmentUrl = `<li><a href="${config.api.base}${attachment.url}">${attachment.name}</a></li>`;
        attachments += attachmentUrl;
      });
      attachments += "</ul></div>";
    }
    return body + attachments;
  };
  posts.forEach((post) => {
    //console.log(post.splash.url);
    let publicationDate =
      post.dateOverride && post.dateOverride.length
        ? post.dateOverride
        : post.published_at;

    feed.addItem({
      title: plainTitle(post.title),
      id: `${config.api.baseClient}/news/${post.slug}/`,
      link: campaignLink(`${config.api.baseClient}/news/${post.slug}/`, "news"),
      description: renderToHtml(post.summary),
      content: generateFullContent(post),
      date: new Date(publicationDate),
      image:
        post.splash && post.splash.url
          ? `${config.api.base}${post.splash.url}`
          : null,
    });
  });

  feed.items = newestItems(feed.items);

  await fs.writeFile("./public/news-rss2.xml", feed.rss2());
  await fs.writeFile("./public/news-atom.xml", feed.atom1());
  await fs.writeFile("./public/news-json1.json", feed.json1());

  console.log("RSS news feeds generated.");
};

init();
