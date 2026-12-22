// Serves dist/ from the same sub-path as GitHub Pages. A "release" cookie makes the service worker file differ, which is
// exactly what a browser sees when a new version is published. Being a cookie, it affects one test and not its neighbours.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("../dist/", import.meta.url);
const BASE = "/anatomy-revision/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".avif": "image/avif", ".bin": "application/octet-stream", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  if (!pathname.startsWith(BASE)) return void res.writeHead(404).end("Not found");
  const file = normalize(decodeURIComponent(pathname.slice(BASE.length)) || "index.html");
  try {
    let body = await readFile(new URL(join(".", file).replaceAll("\\", "/"), ROOT));
    if (file === "sw.js") {
      const release = /(?:^|; )release=(\d+)/.exec(req.headers.cookie ?? "")?.[1] ?? searchParams.get("release");
      if (release) body = Buffer.concat([body, Buffer.from(`\n// release ${release}`)]);
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" }).end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(4179, () => console.log("ready"));
