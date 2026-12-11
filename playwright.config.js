// @ts-check
// Browser tests for the Vue site (test plan phase 3). They run against a build
// of the app's code (`npm run e2e:build`) and NEVER the live CMS: every CMS
// answer comes from tests/e2e/responses/ (see tests/e2e/offline.js), and the
// clock is frozen, so editing the CMS cannot change or fail a test.
const { defineConfig } = require("@playwright/test");

const PORT = Number(process.env.E2E_PORT || 4173);

module.exports = defineConfig({
  testDir: "./tests/e2e",
  timeout: 30000,
  retries: 0,
  fullyParallel: true,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    headless: true,
    viewport: { width: 1280, height: 720 },
    timezoneId: "America/Chicago",
    locale: "en-US",
    serviceWorkers: "block",
  },
  webServer: {
    command: "node tests/e2e/server.cjs",
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
