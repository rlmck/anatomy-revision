// Works out the best angle for every structure and writes src/atlas/angles.json. Needs `npm run dev` running.
//   node tools/atlas/angles.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = async () => {
  const p = await browser.newPage({ viewport: { width: 400, height: 400 } });
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto("http://localhost:5173/tools/atlas/angles.html");
  await p.waitForFunction(() => document.title === "ready");
  return p;
};
const pages = await Promise.all(Array.from({ length: 10 }, page));
const total = await pages[0].evaluate(() => window.total);
const step = Math.ceil(total / pages.length);
const all = Object.assign({}, ...(await Promise.all(pages.map((p, i) => p.evaluate(([a, b]) => window.survey(a, b), [i * step, (i + 1) * step])))));
await browser.close();
for (const [id, v] of Object.entries(all)) if (v.share < 0.4) console.log(id.padEnd(36), v.az, v.share, (v.clear ?? []).join(" "));
for (const v of Object.values(all)) delete v.share;
writeFileSync("src/atlas/angles.json", `{\n${Object.entries(all).map(([id, v]) => `${JSON.stringify(id)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
