// Everything that must pass before a change is called done. The four parts don't depend on each other, so they run together.
import { spawn } from "node:child_process";

const parts = {
  "Types": "npx tsc --noEmit",
  "Unit tests": "npx vitest run",
  "Content rules": "node scripts/check-content.mjs",
  "Production build": "npx vite build",
};
const run = (name, command) =>
  new Promise((done) => {
    let out = "";
    const p = spawn(command, { shell: true, env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" } });
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => done({ name, out: out.trim(), ok: code === 0 }));
  });

const results = await Promise.all(Object.entries(parts).map(([n, c]) => run(n, c)));
for (const r of results) console.log(`\n== ${r.name}: ${r.ok ? "pass" : "FAIL"} ==\n${r.out}`);
const failed = results.filter((r) => !r.ok).map((r) => r.name);
console.log(failed.length ? `\n✗ Failed: ${failed.join(", ")}` : "\n✓ All checks pass");
process.exit(failed.length ? 1 : 0);
