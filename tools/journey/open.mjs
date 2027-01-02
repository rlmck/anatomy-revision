// What play.mjs and shot.mjs share: the built journey, open in a browser with its clock stopped. Run `npx vite build` first.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import http from "node:http";
const BASE = "/anatomy-revision/", types = { html: "text/html", js: "text/javascript", css: "text/css", png: "image/png", svg: "image/svg+xml", woff2: "font/woff2" };
export async function open(W, H, { dpr = 1, calm = false, still = true } = {}) {
  const srv = http.createServer((q, r) => { const f = (process.env.DIST ?? "dist") + "/" + q.url.split(/[?#]/)[0].slice(BASE.length); if (!q.url.startsWith(BASE) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": types[f.split(".").pop()] ?? "application/octet-stream" }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: dpr, reducedMotion: calm ? "reduce" : "no-preference" }); const bad = [];
  p.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|404|parallel_shader/.test(m.text()) && bad.push(m.text().slice(0, 900))); p.on("pageerror", (e) => bad.push(e.message + " " + e.stack?.slice(0, 400)));
  await p.goto(`http://localhost:${srv.address().port}${BASE}journey.html`); await p.waitForFunction(() => window.lesson, null, { timeout: 25000 }).catch(() => { console.log(bad.join("\n")); process.exit(1); });
  await p.evaluate((still) => { window.lesson.held = true; window.lesson.size.sharp = devicePixelRatio; window.lesson.fit(); if (still) document.head.append(Object.assign(document.createElement("style"), { textContent: "* { transition: none !important; animation: none !important }" })); }, still);
  return { p, bad, shut: async () => { await b.close(); srv.close(); } };
}
