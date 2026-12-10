// =============================================================================
// Saves fresh CMS answers for the generator tests. The ONLY part of the tests
// that talks to the CMS, and it runs only when someone runs it by hand:
//
//   node tests/generators/record.mjs
//
// Then regenerate the golden output (UPDATE_GOLDEN=1 npm run tests) and read
// both diffs before committing. Until someone does, the saved answers never
// change, whatever happens in the CMS.
// =============================================================================
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const { runGenerators, outputs } = require("./run.cjs");
const here = path.dirname(fileURLToPath(import.meta.url));

fs.rmSync(path.join(here, "responses"), { recursive: true, force: true });
const dir = runGenerators("record");
const saved = fs.readdirSync(path.join(here, "responses")).length;
console.log(
  `saved ${saved} CMS answers; the generators wrote ${
    outputs(dir).length
  } files`
);
fs.rmSync(dir, { recursive: true, force: true });
