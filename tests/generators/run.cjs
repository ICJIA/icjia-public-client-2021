// =============================================================================
// Runs the build's content generators in a scratch folder, through
// offline.cjs. The list of generators is read from package.json's
// "generate:search" and "generate:feeds" scripts, so the tests always run what
// the build runs, in the same order.
//
// Each generator writes ./public/... relative to where it runs, so it runs in
// a scratch folder with its own copy of generators/, links to the repo's src/
// and node_modules/, and an empty public/. Nothing in the repo is read from
// public/ or written.
// =============================================================================
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
// The clock the generators see: a fixed Chicago afternoon.
const FAKE_NOW = "2026-12-10T18:00:00Z";

const generatorFiles = () => {
  const { scripts } = require(path.join(ROOT, "package.json"));
  return ["generate:search", "generate:feeds"].flatMap((name) =>
    scripts[name]
      .split("&&")
      .map((step) => step.trim().match(/^node\s+(\S+)$/))
      .map((m, i) => {
        if (!m) throw new Error(`${name}: step ${i + 1} is not "node <file>"`);
        return m[1];
      })
  );
};

const runGenerators = (mode) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "icjia-generators-"));
  for (const link of ["src", "node_modules", "package.json"])
    fs.symlinkSync(path.join(ROOT, link), path.join(dir, link));
  // generators/ is COPIED, not linked: searchIndexAndSitemap.js loads its
  // input with require("../public/api/…"), relative to its own file. Linked,
  // that resolved to the repo's own public/api, which a dev build fills from
  // the live CMS, so the test read live data.
  fs.cpSync(path.join(ROOT, "generators"), path.join(dir, "generators"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(dir, "public/api"), { recursive: true });

  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TZ: "America/Chicago",
    FAKE_NOW,
    CMS_RECORD_FROM: process.env.CMS_RECORD_FROM || "",
    [mode === "record" ? "CMS_RECORD" : "CMS_REPLAY"]: "1",
  };
  for (const file of generatorFiles()) {
    try {
      execFileSync(
        process.execPath,
        [
          "--require",
          path.join(__dirname, "offline.cjs"),
          path.join(dir, file),
        ],
        { cwd: dir, env, stdio: "pipe" }
      );
    } catch (err) {
      throw new Error(`${file} failed:\n${err.stderr || err.message}`);
    }
  }
  return dir;
};

// Every file the generators wrote, as paths relative to the scratch folder.
const outputs = (dir) => {
  const found = [];
  const walk = (rel) => {
    for (const entry of fs.readdirSync(path.join(dir, rel), {
      withFileTypes: true,
    })) {
      const next = path.join(rel, entry.name);
      if (entry.isDirectory()) walk(next);
      else found.push(next);
    }
  };
  walk("public");
  return found.sort();
};

module.exports = { ROOT, FAKE_NOW, generatorFiles, runGenerators, outputs };
