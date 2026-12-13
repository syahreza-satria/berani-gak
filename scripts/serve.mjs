// Minimal static server for the exported site, used for local preview and E2E.
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const port = Number(process.env.PORT ?? 3000);

const TYPES = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

// E2E only: makes `sw.js` differ so the update flow can be exercised.
let swRevision = 0;

createServer(async (request, response) => {
  const { pathname, search } = new URL(request.url ?? "/", "http://localhost");

  if (process.env.E2E === "1" && pathname === "/__test__/bump-sw") {
    swRevision += 1;
    response.writeHead(204).end();
    return;
  }

  let file = path.join(root, decodeURIComponent(pathname));
  if (!file.startsWith(root)) {
    response.writeHead(403).end();
    return;
  }

  let info = await stat(file).catch(() => null);
  if (info?.isDirectory()) {
    if (!pathname.endsWith("/")) {
      response.writeHead(308, { Location: `${pathname}/${search}` }).end();
      return;
    }
    file = path.join(file, "index.html");
    info = await stat(file).catch(() => null);
  }

  const status = info ? 200 : 404;
  if (!info) file = path.join(root, "404.html");

  const headers = {
    "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-cache",
  };

  if (pathname === "/sw.js" && info) {
    const source = await readFile(file, "utf8");
    response.writeHead(200, headers).end(swRevision ? `${source}\n// revision ${swRevision}` : source);
    return;
  }

  response.writeHead(status, headers);
  createReadStream(file)
    .on("error", () => response.end())
    .pipe(response);
}).listen(port, () => console.log(`Serving out/ on http://localhost:${port}`));
