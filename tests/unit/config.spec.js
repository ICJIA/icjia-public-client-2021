// =============================================================================
// Configuration and static data integrity tests
// Validates config files, API data structure, and build settings.
// =============================================================================
/* eslint-env mocha */
import { expect } from "chai";
import config from "@/config/config.json";

const fs = require("fs");
const ROOT = process.cwd();

describe("Application config (config.json)", () => {
  it("has API base URL using HTTPS", () => {
    expect(config.api.base).to.match(/^https:\/\//);
  });

  it("has GraphQL endpoint using HTTPS", () => {
    expect(config.api.baseGraphQL).to.match(/^https:\/\//);
  });

  it("has client base URL using HTTPS", () => {
    expect(config.api.baseClient).to.match(/^https:\/\//);
  });

  it("has a login path", () => {
    expect(config.api.login).to.be.a("string");
    expect(config.api.login).to.include("/auth/");
  });

  it("has a reasonable timeout", () => {
    expect(config.api.timeout).to.be.a("number");
    expect(config.api.timeout).to.be.greaterThan(1000);
    expect(config.api.timeout).to.be.lessThan(60000);
  });

  it("points to icjia domains", () => {
    expect(config.api.base).to.include("icjia");
    expect(config.api.baseClient).to.include("icjia");
  });
});

// The checks on public/api/*.json (the lists the build downloads from the
// CMS) moved to generators.spec.js in v1.5.162, where they run on saved CMS
// answers: here they read live data and could fail when the CMS changed.

describe("Environment files", () => {
  it(".env.sample exists", () => {
    expect(fs.existsSync(ROOT + "/.env.sample")).to.be.true;
  });

  it(".gitignore blocks .env files", () => {
    const gitignore = fs.readFileSync(ROOT + "/.gitignore", "utf8");
    expect(gitignore).to.include(".env");
  });
});

describe("Build configuration", () => {
  it("vue.config.js disables production source maps", () => {
    const vueConfig = fs.readFileSync(ROOT + "/vue.config.js", "utf8");
    expect(vueConfig).to.include("productionSourceMap: false");
  });

  it("babel.config.js strips console in production", () => {
    const babelConfig = fs.readFileSync(ROOT + "/babel.config.js", "utf8");
    expect(babelConfig).to.include("transform-remove-console");
  });

  it("netlify.toml pins a NODE_VERSION", () => {
    const netlify = fs.readFileSync(ROOT + "/netlify.toml", "utf8");
    expect(netlify).to.match(/NODE_VERSION\s*=\s*"\d+"/);
  });
});
