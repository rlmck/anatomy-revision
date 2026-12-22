import { existsSync, readdirSync, writeFileSync } from "node:fs";

/** Lists the pictures from screens.spec.ts on one page, test-results/screens/index.html. */
export default function gallery() {
  const dir = "test-results/screens";
  if (!existsSync(dir)) return;
  const names = [...new Set(readdirSync(dir).filter((f) => f.endsWith(".png")).map((f) => f.replace(/-(phone|laptop)-(light|dark)\.png$/, "")))].sort();
  const title = (n: string) => n.replace(/^\d+-/, "").replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase());
  const picture = (n: string, size: string) =>
    ["light", "dark"].map((t) => `${n}-${size}-${t}.png`).filter((f) => existsSync(`${dir}/${f}`)).map((f) => `<a href="${f}"><img class="${size}" src="${f}" alt="${f}" loading="lazy"></a>`).join("");
  writeFileSync(
    `${dir}/index.html`,
    `<!DOCTYPE html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Every screen</title>
<style>body{margin:0;padding:24px;background:#d5d9dc;color:#14222d;font:16px/1.5 system-ui}h2{margin:40px 0 12px}div{display:flex;flex-wrap:wrap;gap:12px}img{display:block;border-radius:4px}.phone{width:206px}.laptop{width:640px;max-width:100%}</style>
<h1>Every screen</h1>${names.map((n) => `<h2>${title(n)}</h2><div>${picture(n, "phone")}${picture(n, "laptop")}</div>`).join("\n")}</html>\n`,
  );
}
