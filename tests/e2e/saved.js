// Reads the saved CMS answers in tests/e2e/responses/, so a test can say
// "the page shows the first saved post" instead of naming today's post: after
// `npm run e2e:record` the expectations follow the new recording by themselves.
const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "responses");
// While recording (record.cjs), the answers being replaced stand in for those
// not recorded yet: some tests need one before they can start.
const BEFORE = path.join(__dirname, "responses.before");
const read = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .sort()
        .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))
    : [];
const all = () => [...read(DIR), ...read(BEFORE)];

// The data of the saved GraphQL answer whose query is named `name` (e.g.
// "query Home", "{ articles") and whose variables include `vars`.
exports.saved = (name, vars = {}) => {
  const hit = all().find((r) => {
    if (!r.body) return false;
    const body = JSON.parse(r.body);
    return (
      body.query.replace(/\s+/g, " ").includes(name) &&
      Object.entries(vars).every(
        ([k, v]) =>
          JSON.stringify((body.variables || {})[k]) === JSON.stringify(v)
      )
    );
  });
  if (!hit)
    throw new Error(`no saved CMS answer for ${name}: run npm run e2e:record`);
  return hit.data.data;
};

// A saved REST answer, by the end of its address (e.g. "/api/publications").
exports.savedRest = (urlEnd) => {
  const hit = all().find((r) => !r.body && r.request.endsWith(urlEnd));
  if (!hit)
    throw new Error(
      `no saved CMS answer for ${urlEnd}: run npm run e2e:record`
    );
  return hit.data;
};

// Every saved REST answer whose address contains `part`, lists joined.
exports.savedRestAll = (part) =>
  all()
    .filter((r) => !r.body && r.request.includes(part))
    .flatMap((r) => r.data.data);
