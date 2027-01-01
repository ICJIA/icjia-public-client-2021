// =============================================================================
// `npm run e2e:record`: the ONLY thing that asks the live CMS, run by hand
// when the saved answers should be refreshed (never in CI or on Netlify).
//
// Sets tests/e2e/responses/ aside, builds the app, then runs the browser tests in
// record mode until a pass is clean (a test can only click into a post once
// the list's answer exists, so the first pass may fail), and finally once more
// offline, as CI does. Review and commit the new responses afterwards.
// =============================================================================
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const run = (cmd, env = {}) => {
  try {
    execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });
    return true;
  } catch {
    return false;
  }
};

const DIR = path.join(__dirname, "responses");
const BEFORE = path.join(__dirname, "responses.before"); // read by saved.js
if (!fs.existsSync(BEFORE)) fs.renameSync(DIR, BEFORE);
fs.rmSync(DIR, { recursive: true, force: true });
if (!run("npm run e2e:build")) process.exit(1);
let clean = false;
for (let pass = 1; pass <= 3 && !clean; pass++) {
  console.log(`\n[e2e:record] record pass ${pass}`);
  clean = run("npx playwright test", { CMS_RECORD: "1" });
}
if (!clean) {
  console.error("[e2e:record] still failing after 3 record passes: see above");
  process.exit(1);
}
fs.rmSync(BEFORE, { recursive: true, force: true });
console.log("\n[e2e:record] offline check");
process.exit(run("npx playwright test") ? 0 : 1);
