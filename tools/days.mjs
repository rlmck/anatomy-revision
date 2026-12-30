// Plays the app through a month of evenings, with made-up learners and the real app code.
//   node tools/days.mjs            a table for each learner
//   node tools/days.mjs --days     every day of every learner
//   node tools/days.mjs --for=60   another number of evenings
// How long a session takes is worked out from its words: see WORDS_A_MINUTE and the seconds below.
import { createServer } from "vite";

const START = new Date(2026, 11, 23, 19).getTime();
const DAY = 86_400_000;
const DAYS = Number(process.argv.find((a) => a.startsWith("--for="))?.slice(6) ?? 30);
const every = process.argv.includes("--days");

// The app expects a page. It gets just enough of one.
Object.assign(globalThis, {
  location: { hash: "" },
  history: { pushState: (_a, _b, h) => (location.hash = h), replaceState: (_a, _b, h) => (location.hash = h) },
  document: { addEventListener() {}, visibilityState: "visible", querySelectorAll: () => [], getElementById: () => ({ scrollTop: 0, scrollTo() {}, querySelector: () => null }), documentElement: { dataset: {} } },
  matchMedia: () => ({ matches: true, addEventListener() {} }),
  addEventListener() {},
  scrollTo() {},
});
// Nothing is stored, and the app says so once for every learner.
console.warn = () => {};
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
const load = (f) => vite.ssrLoadModule(f);
const { App } = await load("/src/app.ts");
const { Store } = await load("/src/store.ts");
const { cards, cardById } = await load("/src/content.ts");
const play = await load("/src/play.ts");
const { facing } = await load("/src/mixups.ts");
const { isDue } = await load("/src/schedule.ts");
const { dayKey } = await load("/src/dates.ts");

/* ---------- how long things take ---------- */
// Adults read non-fiction silently at about 238 words a minute (Brysbaert 2019). Someone tired, learning new words, is slower.
const PACE = { brisk: { wpm: 240, think: 3 }, usual: { wpm: 200, think: 4.5 }, tired: { wpm: 160, think: 6.5 } };
const TAP = 1; // the press and the movement after it
const PICTURE = 2;
const words = (s) => (s ?? "").split(/\s+/).filter(Boolean).length;
const costs = (pace) => {
  const { wpm, think } = PACE[pace];
  const read = (s) => (words(s) / wpm) * 60;
  return {
    card: (c, side, isNew, knew) => read(c[side]) + think + TAP + read(c[side === "term" ? "definition" : "term"]) + (isNew || !knew ? read(c.explanation) + PICTURE + read([c.origin, c.insertion, c.action, c.nerve].filter(Boolean).join(" ")) : 0.5) + TAP,
    // Options are skimmed rather than read, so they count for two thirds.
    quiz: (c, step, right) => read(c[step.side]) + 0.67 * step.options.reduce((n, id) => n + read(cardById.get(id)?.[step.side === "term" ? "definition" : "term"]), 0) + think / 2 + TAP + (right ? 1.5 : read(c.explanation) + PICTURE) + TAP,
    // Two cards side by side with the difference, then a clue and two names.
    mix: (s, right) => {
      const { a, b, t, clues } = facing(s.pair);
      const both = read(`${a.term} ${a.definition} ${b.term} ${b.definition}`) + PICTURE;
      return (s.teach ? both + read(t) + think / 2 + TAP : 0) + read(clues[s.id === a.id ? 0 : 1][s.clue]) + think / 2 + TAP + (right ? 1.5 : both + read(t)) + TAP;
    },
    label: (right) => think + 3 + TAP + (right ? 1.5 : 4) + TAP,
    game: { match: 25 + think * 6, blitz: 68, sort: 8 + 10 * (think * 0.8), order: 6 + 6 * (think * 0.8) },
    case: (c, marks) => read(c.story) + c.steps.reduce((n, s, i) => n + read(`${s.more ?? ""} ${s.q}`) + 0.67 * read((s.options ?? []).map((o) => o.t).join(" ")) + think + TAP + read(s.say) + read((s.options ?? []).filter((o, k) => o.ok || (!marks[i] && k === 0)).map((o) => o.why).join(" ")) + PICTURE + TAP, 0) + read(c.end.t) + read(c.steps.map((s) => s.short).join(" ")) + 3,
  };
};

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

async function live(l) {
  const random = (Math.random = seeded(l.seed ?? 11));
  let now = START;
  location.hash = "";
  const app = new App(await Store.open(), () => now);
  await app.start();
  const cost = costs(l.pace);
  const log = [];
  const run = (more) => {
    let secs = 0;
    const by = {};
    const n = { review: 0, new: 0, label: 0, quiz: 0, mix: 0, game: "", case: "" };
    const before = app.today;
    app.go("today");
    const said = app.plan(more);
    app.begin();
    for (let guard = 0; app.screen === "session" && guard < 200; guard++) {
      const step = app.current;
      const took = (s) => { secs += s; now += s * 1000; (by[step.kind] ??= []).push(s); };
      if (step.kind === "game") {
        n.game = `${step.game}/${step.set}`;
        took(cost.game[step.game]);
        const marks = play.cardsIn(play.setOf(step.set)).map((id) => ({ id, right: random() < l.good + 0.05 }));
        app.finishGame(step, { right: marks.filter((m) => m.right).length, all: marks.length, put: [] }, marks);
        app.next();
      } else if (step.kind === "case") {
        const c = play.setOf(step.set);
        n.case = c.id;
        const marks = c.steps.map(() => random() < l.good);
        took(cost.case(c, marks));
        for (const m of marks) { app.answerCase("0", m); app.nextInCase(); }
        app.next();
      } else if (step.kind === "mix") {
        const right = random() < l.good + (step.teach ? 0.1 : 0);
        n.mix++;
        took(cost.mix(step, right));
        app.choose(right ? step.id : step.pair.split("|").find((x) => x !== step.id));
        app.next();
      } else {
        const c = cardById.get(step.id);
        const rec = app.records.get(step.id);
        // A new card is often half known already, because this is revision.
        const knew = random() < (step.kind === "new" ? l.fresh : l.good);
        n[step.kind]++;
        if (step.options || step.kind === "label") {
          const right = step.kind === "label" ? random() < l.good : random() < (rec ? l.good + 0.1 : l.fresh + 0.2);
          took(step.kind === "label" ? cost.label(right) : cost.quiz(c, step, right));
          app.pick(right ? step.id : (step.options ?? []).find((o) => o !== step.id) ?? "none");
          app.next();
        } else {
          took(cost.card(c, step.side, step.kind === "new", knew));
          app.rate(knew);
        }
      }
    }
    if (app.screen !== "done") throw new Error(`stuck on ${app.screen}`);
    log.push({ day: before, more, ...n, by, mins: secs / 60, said: said.steps.length });
  };
  for (let d = 0; d < DAYS; d++) {
    now = START + d * DAY;
    if (l.misses?.(d, random)) { log.push({ day: dayKey(now), missed: true }); continue; }
    run(false);
    for (let i = 0; i < (l.more?.(d, random) ?? 0); i++) run(true);
  }
  now = START + DAYS * DAY - 11 * 3_600_000; // the morning after the last one
  const core = cards.filter((c) => c.tier === "core");
  const recs = [...app.records.values()];
  const top = core.filter((c) => c.rank <= 180);
  const chance = (list) => list.filter((c) => app.learnt(c.id)).length;
  const { recallNow } = await load("/src/schedule.ts");
  return {
    log,
    end: {
      met: core.filter((c) => app.records.has(c.id)).length,
      learnt: chance(core),
      top: chance(top),
      never: core.filter((c) => app.records.has(c.id) && app.records.get(c.id).reps + (app.records.get(c.id).at ? 1 : 0) < 2).length,
      due: recs.filter((r) => isDue(r, dayKey(now))).length,
      recall: Math.round((100 * core.reduce((n, c) => n + (app.records.has(c.id) ? recallNow(app.records.get(c.id), now) : 0), 0)) / core.length),
    },
  };
}

const LEARNERS = [
  { name: "Steady", pace: "usual", good: 0.85, fresh: 0.5 },
  { name: "Strong and brisk", pace: "brisk", good: 0.93, fresh: 0.7 },
  { name: "Tired, bad days", pace: "tired", good: 0.65, fresh: 0.3 },
  { name: "Misses one in three", pace: "usual", good: 0.8, fresh: 0.5, misses: (d) => d % 3 === 1 },
  { name: "Away for Christmas", pace: "usual", good: 0.8, fresh: 0.5, misses: (d) => d >= 1 && d <= 5 },
  { name: "Another 10 most days", pace: "usual", good: 0.85, fresh: 0.5, more: (_d, r) => (r() < 0.7 ? 1 : 0) },
  { name: "An hour a day", pace: "usual", good: 0.85, fresh: 0.5, more: () => 4 },
];
const spent = {};
const f = (n) => n.toFixed(1);
console.log("learner               days  mins: usual  longest  shortest  more  | reviews new a day | met  learnt  of top 180  recall  due | game back after, case back after");
for (const l of LEARNERS) {
  const { log, end } = await live(l);
  const main = log.filter((x) => !x.missed && !x.more);
  const more = log.filter((x) => x.more);
  const mins = main.map((x) => x.mins).sort((a, b) => a - b);
  for (const x of log) for (const [k, list] of Object.entries(x.by ?? {})) ((spent[l.pace] ??= {})[k] ??= []).push(...list);
  const gap = (k) => {
    const at = {};
    let least = Infinity;
    const seen = log.filter((x) => x[k]);
    seen.forEach((x, i) => { if (at[x[k]] !== undefined) least = Math.min(least, i - at[x[k]]); at[x[k]] = i; });
    return least === Infinity ? "never" : `${least} sessions`;
  };
  const mean = (list, k) => f(list.reduce((n, x) => n + x[k], 0) / list.length);
  console.log(
    `${l.name.padEnd(21)} ${String(main.length).padStart(4)}  ${f(mins[mins.length >> 1]).padStart(11)}  ${f(mins.at(-1)).padStart(7)}  ${f(mins[0]).padStart(8)}  ${(more.length ? mean(more, "mins") : "-").padStart(4)}  | ${mean(main, "review").padStart(7)} ${mean(main, "new").padStart(9)} | ${String(end.met).padStart(3)}  ${String(end.learnt).padStart(6)}  ${String(end.top).padStart(10)}  ${String(end.recall).padStart(5)}%  ${String(end.due).padStart(3)} | ${gap("game")}, ${gap("case")}`,
  );
  if (every) for (const x of log) console.log(x.missed ? `   ${x.day}  missed` : `   ${x.day}${x.more ? " +" : "  "} ${f(x.mins).padStart(5)} min  ${x.review} reviews, ${x.new} new, ${x.label} label, ${x.quiz} quiz  ${x.game}  ${x.case}`);
}
console.log("\nSeconds each, on average:");
for (const [pace, kinds] of Object.entries(spent)) console.log(`  ${pace.padEnd(6)} ${Object.entries(kinds).map(([k, v]) => `${k} ${f(v.reduce((a, b) => a + b, 0) / v.length)}`).join(", ")}`);
await vite.close();
