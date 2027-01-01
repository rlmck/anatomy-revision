// node tools/journey/play.mjs <w> <h> [chapter]   plays the whole journey, answering (every third one wrong), and reports anything cut off, overlapping or broken, and how long it all takes.
import { open } from "./open.mjs"; const [W, H, only] = process.argv.slice(2), { p, bad, shut } = await open(+W, +H);
const out = await p.evaluate(async (only) => {
  const l = window.lesson, $ = (q) => document.querySelector(q), nap = (ms) => new Promise((f) => setTimeout(f, ms)), log = [], time = {}; l.held = true; let asked = 0, last = -1, secs = 0, stuck = 0, t0 = performance.now();
  const off = (el) => { const r = el.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < 0); };
  const look = (x, when) => {
    const cap = $("#cap"), c = cap.lastElementChild; if (c) { const a = c.getBoundingClientRect(), b = cap.getBoundingClientRect(); if (a.height > b.height + 1) log.push(`${x.id} ${when}: words ${Math.round(a.height)} high in ${Math.round(b.height)}`); if (off(c)) log.push(`${x.id} ${when}: words off the screen`); }
    for (const b of document.querySelectorAll("#picks.in button, #toy button, #toy canvas, #ctl button, .legs div")) if (off(b) || b.scrollWidth > b.clientWidth + 1) log.push(`${x.id} ${when}: off or cut: ${b.textContent.slice(0, 20)}`);
    const t = [...document.querySelectorAll("#tags span")].filter((e) => +e.style.opacity > 0.4).map((e) => [e.querySelector("b")?.textContent, (e.querySelector("b") ?? e).getBoundingClientRect()]);
    t.forEach(([n, a], i) => { if (a.left < 0 || a.right > innerWidth) log.push(`${x.id} ${when}: tag off: ${n}`); t.slice(i + 1).forEach(([m, b]) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) log.push(`${x.id} ${when}: tags overlap: ${n} / ${m}`); }); });
  };
  const from = only ? l.ALL.findIndex((x) => x.c.id === only) : 0; l.begin(from); let seen = null, half = false;
  while (performance.now() - t0 < 560000) {
    const x = l.at(), st = l.here.st; if (only && x.c.id !== only) break;
    if (st !== seen) { if (seen) stuck = 0; seen = st; half = false; await nap(260); }
    l.step(0.05); l.float(0.05); if (l.here.st !== st) continue; secs += 0.05; time[x.c.id] = (time[x.c.id] ?? 0) + 0.05; stuck++;
    if (!half && st.k > 0.75 && (!x.b.ask || st.answered)) { half = true; await nap(0); look(x, st.answered ? "after" : "line"); }
    if (l.here.wait === "ask" && !st.answered) { await nap(300); for (let k = 0; k < 30; k++) { l.step(0.05); l.float(0.05); } await nap(900); if (!$("#picks").classList.contains("in")) log.push(`${x.id}: answers never came`); look(x, "ask"); const a = x.b.ask; secs += 8; time[x.c.id] += 8; $("#picks").children[asked++ % 3 === 2 ? (a.right + 1) % a.a.length : a.right].click(); await nap($("#picks .wrong") ? 1990 : 1290); look(x, "answered"); }
    if (l.here.wait === "find" && st.n >= 0 && !st.over) { const w = x.b.find[st.n]; if (w) { st.hit(st.n % 2 ? w[1] : "pons"); await nap(300); } }
    if (l.here.wait === "find") await nap(30);
    if (l.here.wait === "toy") { const b = [...document.querySelectorAll("#toy button")]; b[stuck % 2 && b.length === 2 ? 0 : 0]?.click(); for (let k = 0; k < 8; k++) { l.step(0.05); l.float(0.05); } await nap(5); }
    if (l.here.wait === "go") { look(x, "go"); await nap(20); $("#play").click(); }
    if (l.here.wait === "end") { await nap(900); const e = $("#end").getBoundingClientRect(); log.push(`END ${getComputedStyle($("#end")).opacity} ${$("#score").textContent}`); break; }
    if (stuck > 3000) { log.push(`${x.id}: stuck, waiting for ${l.here.wait}`); l.enter(l.here.i + 1, { jump: true }); stuck = 0; if (l.here.i >= l.ALL.length - 1) break; }
  }
  return { log, time, minutes: secs / 60, at: l.at().id };
}, only);
console.log(W + "x" + H, out.log.join("\n"), JSON.stringify(Object.fromEntries(Object.entries(out.time).map(([k, v]) => [k, Math.round(v)]))), out.minutes.toFixed(1), out.at, [...new Set(bad)].join("\n")); await shut();
