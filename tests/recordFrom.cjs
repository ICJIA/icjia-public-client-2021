// Recording from a CMS that does not answer under its public name yet (a new
// server, a local copy). CMS_RECORD_FROM holds pairs "public=other", with
// commas between them:
//
//   CMS_RECORD_FROM="https://agency.icjia-api.cloud=http://127.0.0.1:1441"
//
// The saved answers keep the public name. Never used when the tests replay.
const pairs = (process.env.CMS_RECORD_FROM || "")
  .split(",")
  .filter(Boolean)
  .map((pair) => pair.split("="));

exports.recordFrom = (url) => {
  const hit = pairs.find(([name]) => url.startsWith(name));
  return hit ? hit[1] + url.slice(hit[0].length) : url;
};
