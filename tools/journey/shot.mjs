// node tools/journey/shot.mjs <w> <h> <prefix> <id[:how]>…   how: a number from 0 to 1 is how far through the line (0.9 if left out), r or w answers right or wrong, tN is a ride at N seconds, menu, card. The id "title" is the start. Saved in test-results/journey. BARE=1 hides the words, DPR=2 is as sharp as a phone.
import { open } from "./open.mjs";
const [W, H, out, ...ids] = process.argv.slice(2), { p, bad, shut } = await open(W, H, { dpr: +(process.env.DPR ?? 1) });
if (process.env.BARE) await p.addStyleTag({ content: "#foot,#bar,#shade,#tags,#card,#map,#title { display: none !important }" });
for (const x of ids) {
  const [id, how = ""] = x.split(":");
  const ok = await p.evaluate(async ([id, how, old]) => {
    const l = window.lesson, run = (s, d = 0.05) => { for (let k = 0; k < s / d; k++) { if (l.here.st) l.here.st.read = 0; l.step(d); } }, i = l.ALL.findIndex((q) => q.id === id); if (id === "title") { run(0.5, 0.1); l.float(0.1); l.render(0.04); return 1; } if (i < 0) return 0;
    l.begin(i); l.now.u = 1; l.here.st.lead = Math.min(l.here.st.lead, 0.1); if (l.ALL[i].b.t !== undefined) l.here.t = Math.max(l.here.t, l.ALL[i].b.t - 1.2); if (old) l.here.st.sc.age = +old; run(0.3); const st = l.here.st;
    if (/^[rw]$/.test(how)) { const a = l.ALL[i].b.ask; await new Promise((f) => setTimeout(f, 60)); l.answer(how === "r" ? a.right : (a.right + 1) % a.a.length); await new Promise((f) => setTimeout(f, 2100)); run(2); }
    else if (how[0] === "t") { l.here.t = +how.slice(1) - 0.2; l.ALL[i].b = { ...l.ALL[i].b, t: +how.slice(1) }; run(2.2); }
    else if (how === "menu") { l.contents(true); run(0.3); } else if (how === "card") { run(1); document.querySelector(".term")?.click(); }
    else { const k = +(how || 0.9), T = st.T ?? 3; st.age = Math.max(0, T * k - 1.6); if (l.here.wait !== "toy" && T * k > st.age) run(Math.min(1.6, T * k - st.age - 0.02)); else run(1.6); }
    l.now.u = 1; if (how !== "menu") { const h = l.here.held; l.here.held = true; run(1.2, 0.1); l.here.held = h; } for (let k = 0; k < 12; k++) l.float(0.1); l.render(0.04); return 1;
  }, [id, how, process.env.AGE]);
  if (!ok) { console.log("no line called", id); continue; }
  await p.waitForTimeout(how === "title" ? 300 : (await p.evaluate(() => !!document.querySelector("#picks.room"))) ? 1400 : 400); await p.evaluate(() => { window.lesson.float(0.5); window.lesson.render(0.04); }); await p.screenshot({ path: `test-results/journey/${out}-${x.replace(":", "_")}.png` });
}
if (bad.length) console.log([...new Set(bad)].join("\n")); await shut();
