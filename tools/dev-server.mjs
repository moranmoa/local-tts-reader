// Local demo server: serves the project folder so the extension's real files can run in a
// normal browser tab (demo/index.html). /popup.html gets the API shim injected.
//   node tools/dev-server.mjs [port]      then open http://localhost:8765/demo/
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.argv[2]) || 8765;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith("/")) path += "index.html";
    const file = normalize(join(root, path));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    let body = await readFile(file);
    if (path === "/popup.html") {
      // the popup runs inside the demo: give it the chrome.* shim first
      body = Buffer.from(
        body.toString("utf8").replace("<script", '<script src="/demo/shim.js" data-role="popup"></script>\n  <script')
      );
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch (_) {
    res.writeHead(404).end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`demo: http://localhost:${port}/demo/`));
