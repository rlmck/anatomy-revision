// Takes every still picture of the 3D body and writes public/plates/ and src/plates.json. Needs `npm run dev` running.
//   node tools/atlas/plates.mjs             all of them
//   node tools/atlas/plates.mjs deltoid     only those whose id matches, for trying things out
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const OUT = "public/plates";
const LIST = "src/plates.json";
mkdirSync(OUT, { recursive: true });
// CHROMIUM can name a browser for a machine without a graphics chip.
const soft = process.env.CHROMIUM;
const browser = await chromium.launch(soft ? { executablePath: soft, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } : { args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async () => {
  const p = await browser.newPage({ viewport: { width: 800, height: 800 } });
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto("http://localhost:5173/tools/atlas/plates.html");
  await p.waitForFunction(() => document.title === "ready");
  return p;
};
const pages = await Promise.all(Array.from({ length: soft ? 3 : 6 }, open));
const all = await pages[0].evaluate(() => window.scenes().map((s) => s.id));
const queue = all.filter((id) => !only || only.test(id));
const list = existsSync(LIST) ? JSON.parse(readFileSync(LIST, "utf8")) : {};
const save = (buf, ext) => {
  // Named by what's in it, so an update only fetches what changed, and the name says nothing about the picture.
  const name = `${createHash("sha256").update(buf).digest("hex").slice(0, 10)}.${ext}`;
  writeFileSync(`${OUT}/${name}`, buf);
  return [name, buf.length];
};
let bytes = 0;
const bin = (u) => Buffer.from(u.split(",")[1], "base64");
await Promise.all(
  pages.map(async (page) => {
    for (;;) {
      const ids = queue.splice(0, 4);
      if (!ids.length) return;
      for (const s of await page.evaluate((x) => window.shoot(x), ids)) {
        const image = await sharp(await sharp(bin(s.png)).rotate(s.quarter * 90).toBuffer()).resize({ width: Math.round((s.quarter ? s.h : s.w) * 1.15) }).avif({ quality: 50, effort: 5 }).toBuffer();
        const [f, n] = save(image, "avif");
        bytes += n;
        const entry = { f, w: s.quarter ? s.h : s.w, h: s.quarter ? s.w : s.h };
        if (s.at) entry.at = s.at;
        if (s.whole) entry.whole = true;
        if (s.from) entry.from = s.from;
        if (s.targets) entry.targets = s.targets;
        if (s.map) {
          const map = await sharp(bin(s.map.png)).toColourspace("b-w").png({ compressionLevel: 9, palette: false }).toBuffer();
          const [m, k] = save(map, "png");
          bytes += k;
          entry.map = m;
          if (s.map.ids) entry.ids = s.map.ids;
        }
        if (s.seen !== null && s.seen < 0.004) console.log("hardly visible:", s.id, s.seen.toFixed(5));
        list[s.id] = entry;
      }
    }
  }),
);
// A nerve cell isn't in the model, so its cover is the drawing from its own guide, without the words.
if (!only || only.test("topic-cell")) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("http://localhost:5173/#/guide/cell");
  const box = await page.waitForSelector(".neuron svg");
  await page.addStyleTag({ content: ".neuron text { display: none } .neuron .off { opacity: 1 !important } html, body, .page, .page *:has(.neuron) { background: none !important }" });
  await page.waitForTimeout(600);
  const [f] = save(await sharp(await box.screenshot({ omitBackground: true })).resize({ width: 828, height: 690, fit: "cover", position: "left" }).avif({ quality: 50, effort: 5 }).toBuffer(), "avif");
  list["topic-cell"] = { f, w: 720, h: 600 };
  all.push("topic-cell");
}
await browser.close();
// Drawings are looked after by tools/draw/draw.mjs.
if (!only) for (const id of Object.keys(list)) if (!all.includes(id) && !list[id].drawn) delete list[id];
const used = new Set(Object.values(list).flatMap((e) => [e.f, e.map]));
for (const f of readdirSync(OUT)) if (!used.has(f)) unlinkSync(`${OUT}/${f}`);
writeFileSync(LIST, `{\n${Object.keys(list).sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(list[id])}`).join(",\n")}\n}\n`);
console.log(`${Object.keys(list).length} pictures, ${(bytes / 1024).toFixed(0)} KB written`);
