// TEMPORARY, from January 1, 2027 until the names agency.icjia-api.cloud and
// researchhub.icjia-api.cloud point at the new server.
//
// The site reads from the Strapi 5 servers, which answer as agency5 and
// researchhub5 until the names move. Other sites still read the old servers
// under the old names, so the names cannot move first. This runs in Netlify's
// build, after the tests, and writes the new addresses into that copy of the
// code only. To undo it: take it out of the build command in netlify.toml.
import fs from "node:fs";
import path from "node:path";

// These compare addresses found in the content, which keep the old names.
const KEEP = ["generators/partnerLinks.js", "src/utils/brokenLinks.js"];
const OLD = /\b(agency|researchhub)\.icjia-api\.cloud\b/g;

const filesIn = (entry) =>
  fs.statSync(entry).isDirectory()
    ? fs.readdirSync(entry).flatMap((name) => filesIn(path.join(entry, name)))
    : [entry];

let changed = 0;
for (const file of ["src", "generators", "public/index.html"].flatMap(
  filesIn
)) {
  if (KEEP.includes(file) || !/\.(js|mjs|cjs|vue|json|html)$/.test(file)) {
    continue;
  }
  const text = fs.readFileSync(file, "utf8");
  const next = text.replace(OLD, "$15.icjia-api.cloud");
  if (next === text) continue;
  fs.writeFileSync(file, next);
  changed += 1;
}

// A build that quietly read the old servers would show old content.
if (changed < 40) {
  console.error(`Only ${changed} files name the servers; expected 40 or more.`);
  process.exit(1);
}
console.log(`The new servers' addresses are in ${changed} files.`);
