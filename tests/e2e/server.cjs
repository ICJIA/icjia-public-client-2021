// =============================================================================
// Serves the test build (tests/e2e/.dist, made by `npm run e2e:build`) for
// Playwright, the way Netlify serves the site: a real file if there is one,
// the folder's index.html, otherwise the app shell (single-page app).
// =============================================================================
const fs = require("fs");
const http = require("http");
const path = require("path");

const ROOT = path.join(__dirname, ".dist");
const PORT = Number(process.env.E2E_PORT || 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".xml": "application/xml",
  ".txt": "text/plain",
};

if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error("[e2e] no test build: run `npm run e2e:build` first");
  process.exit(1);
}

const fileFor = (urlPath) => {
  const clean = path
    .normalize(decodeURIComponent(urlPath))
    .replace(/^(\.\.[/\\])+/, "");
  const full = path.join(ROOT, clean);
  if (!full.startsWith(ROOT)) return null;
  if (fs.existsSync(full) && fs.statSync(full).isFile()) return full;
  const index = path.join(full, "index.html");
  if (fs.existsSync(index)) return index;
  return null;
};

http
  .createServer((req, res) => {
    const urlPath = new URL(req.url, "http://localhost").pathname;
    const file = fileFor(urlPath) || path.join(ROOT, "index.html");
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => console.log(`[e2e] serving ${ROOT} on :${PORT}`));
