// Draws the cards that the 3D body can't show, such as a nerve cell or a trace, and saves them with the other pictures.
//   node tools/draw/draw.mjs             all of them
//   node tools/draw/draw.mjs capillary   only those whose id matches
// Nothing else needs to be running. CHROMIUM can name a browser if Playwright's own isn't installed.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { finish, start } from "./kit.mjs";

const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const [OUT, LIST] = ["public/plates", "src/plates.json"];
const all = {};
for (const f of readdirSync("tools/draw").filter((f) => !["draw.mjs", "kit.mjs"].includes(f))) Object.assign(all, (await import(`./${f}`)).default);
const list = JSON.parse(readFileSync(LIST, "utf8"));
const font = readFileSync("src/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2").toString("base64");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const queue = Object.keys(all).filter((id) => !only || only.test(id));
const count = queue.length;
let bytes = 0;
// Made here, one after another, because each drawing starts the kit afresh.
const made = Object.fromEntries(queue.map((id) => { start(); const [body, alt, own] = all[id](); return [id, { svg: finish(body), alt, layers: own && [...own.parts, own.clear].map((x) => finish(x)) }]; }));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ viewport: { width: 720, height: 600 }, deviceScaleFactor: 1.5 });
    await page.setContent(`<style>@font-face{font-family:"Atkinson Hyperlegible Next";src:url(data:font/woff2;base64,${font});font-weight:200 800}body{margin:0}</style><p style="font:650 9px 'Atkinson Hyperlegible Next'">.</p><div></div>`);
    await page.evaluate(() => document.fonts.load('650 20px "Atkinson Hyperlegible Next"').then(() => document.querySelector("p").remove()));
    for (let id; (id = queue.shift()); ) {
      await page.evaluate((svg) => void (document.querySelector("div").innerHTML = svg), made[id].svg);
      const image = await sharp(await page.screenshot({ omitBackground: true })).avif({ quality: 52, effort: 5 }).toBuffer();
      const f = `${createHash("sha256").update(image).digest("hex").slice(0, 10)}.avif`;
      writeFileSync(`${OUT}/${f}`, image);
      bytes += image.length;
      list[id] = { f, w: 720, h: 600, whole: true, drawn: made[id].alt };
      if (made[id].layers) {
        // Which part is at each dot, counting from 1, so that the page can colour them.
        const inks = [];
        for (const svg of made[id].layers) {
          await page.evaluate((x) => void (document.querySelector("div").innerHTML = x), svg);
          inks.push(await sharp(await page.screenshot({ omitBackground: true })).extractChannel(3).raw().toBuffer());
        }
        const clear = inks.pop();
        const map = await sharp(Buffer.from(clear.map((c, i) => (c > 127 ? 0 : inks.findIndex((x) => x[i] > 127) + 1))), { raw: { width: 1080, height: 900, channels: 1 } }).toColourspace("b-w").png({ compressionLevel: 9, palette: false }).toBuffer();
        list[id].map = `${createHash("sha256").update(map).digest("hex").slice(0, 10)}.png`;
        writeFileSync(`${OUT}/${list[id].map}`, map);
      }
    }
  }),
);
await browser.close();
for (const id of Object.keys(list)) if (list[id].drawn && !all[id]) delete list[id];
const used = new Set(Object.values(list).flatMap((e) => [e.f, e.map]));
for (const f of readdirSync(OUT)) if (!used.has(f)) unlinkSync(`${OUT}/${f}`);
writeFileSync(LIST, `{\n${Object.keys(list).sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(list[id])}`).join(",\n")}\n}\n`);
console.log(`${count} drawings, ${(bytes / 1024).toFixed(0)} KB written`);
