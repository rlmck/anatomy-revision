import "fake-indexeddb/auto";
import { expect, it, vi } from "vitest";
import { cards } from "../src/content";
import { DAY, HOUR } from "../src/dates";
import type { Step } from "../src/session";

/* The app keeps its state apart from the screens, so it runs here with only enough of a browser to start it. */
const heard: Record<string, () => void> = {};
const on = (type: string, fn: () => void) => void (heard[type] = fn);
const go = (_: unknown, __: string, to?: string) => void (to !== undefined && (location.hash = to));
vi.stubGlobal("location", { hash: "" });
vi.stubGlobal("history", { state: null, pushState: go, replaceState: go });
vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {} }));
vi.stubGlobal("document", { visibilityState: "visible", addEventListener: on, querySelectorAll: () => [], getElementById: () => ({ scrollTop: 0, scrollTo() {}, querySelector: () => null }), documentElement: { dataset: {} } });
vi.stubGlobal("addEventListener", on);
const { App } = await import("../src/app");
const { Store } = await import("../src/store");
type App = InstanceType<typeof App>;

const T = new Date(2026, 11, 23, 19).getTime();
let n = 0;
async function open({ name = `app-${n++}`, now = () => T, hash = "" } = {}) {
  location.hash = hash;
  const app = new App(await Store.open(name), now);
  await app.start();
  return app;
}
/** Answers whatever is showing, and moves on. */
function answer(app: App, right = true) {
  const step = app.current!;
  if (step.kind === "game") app.finishGame(step, { right: 1, all: 1, put: [] }, []);
  else if (step.kind === "case") {
    while (!app.current!.picked) {
      app.answerCase("0", right);
      app.nextInCase();
    }
  } else if (step.kind === "quiz" || step.kind === "label") app.pick(right ? step.id : (step.options ?? []).find((o) => o !== step.id) ?? "none");
  else return app.rate(right);
  app.next();
}
const finish = (app: App) => {
  app.begin();
  while (app.screen === "session") answer(app);
};
const saved = () => new Promise((done) => setTimeout(done, 60));

it("opens on Today when the address is broken", async () => {
  expect((await open({ hash: "#/%" })).screen).toBe("today");
  expect((await open({ hash: "#/guide/50%" })).screen).toBe("guides");
});

it("leaves yesterday's finish behind when it's looked at the next day", async () => {
  let now = T;
  const app = await open({ now: () => now });
  finish(app);
  expect(app.screen).toBe("done");
  now += DAY;
  heard.visibilitychange!();
  expect([app.screen, location.hash]).toEqual(["today", "#/"]);
});

it("carries a session past 4 am, but not into the next evening", async () => {
  let now = new Date(2026, 11, 24, 3, 50).getTime();
  const app = await open({ now: () => now });
  app.begin();
  now += HOUR / 2;
  heard.visibilitychange!();
  expect(app.screen).toBe("session");
  Object.assign(document, { visibilityState: "hidden" });
  heard.visibilitychange!();
  now += DAY / 2;
  Object.assign(document, { visibilityState: "visible" });
  heard.visibilitychange!();
  expect(app.screen).toBe("today");
});

it("takes in what another window saved, instead of writing over it", async () => {
  const [one, two] = [await open({ name: "shared" }), await open({ name: "shared" })];
  one.begin();
  await saved();
  const first = one.current!.id;
  answer(one, false);
  answer(one);
  answer(one);
  one.toggleFlag(first);
  await saved();
  two.go("session");
  expect(two.session!.pos).toBe(3);
  answer(two);
  two.toggleFlag(two.current!.id);
  await saved();
  const now = await open({ name: "shared" });
  expect(now.session!.pos).toBe(4);
  expect(now.records.get(first)!.wrong).toBe(1);
  expect(now.flags).toHaveLength(2);
  expect(one.flags).toEqual(now.flags);
});

it("gives a game's result to that game, even if the learner has just left it", async () => {
  const app = await open();
  app.begin();
  app.playGame("order");
  const step = app.current!;
  app.go("today");
  app.finishGame(step, { right: 5, all: 6, put: [] }, []);
  expect(app.practice!.steps[0]!.score).toMatchObject({ right: 5 });
  expect(app.session!.steps.some((x) => x.score)).toBe(false);
  // Without the clock there's nothing to compare, and it still counts as played.
  app.playGame("blitz");
  const blitz = app.current!;
  app.finishGame(blitz, { right: 12, all: 12, put: [], calm: true }, []);
  expect(app.played[`blitz/${blitz.set}`]).toMatchObject({ times: 1 });
  expect(app.played[`blitz/${blitz.set}`]!.best).toBeUndefined();
});

it("never gives the same set again straight away", async () => {
  const app = await open();
  app.playGame("order");
  for (let i = 0; i < 40; i++) {
    const { set } = app.current!;
    app.finishGame(app.current!, { right: 1, all: 1, put: [] }, []);
    app.playGame("order");
    expect(app.current!.set).not.toBe(set);
  }
});

it("drops a case that has been given more steps since it was left", async () => {
  const store = await Store.open("old-case");
  const step = (x: Partial<Step>): Step => ({ kind: "case", id: "", side: "term", set: "case:kitchen-fall", ...x });
  const round = (s: Step) => ({ day: "2026-12-23", more: false, steps: [s], pos: 0, finished: false });
  await store.save({ practice: round(step({ at: 2, picked: "done" })) });
  expect((await open({ name: "old-case" })).practice).toBeNull();
  await store.save({ practice: round(step({ at: 2, picks: ["0", "0"] })) });
  expect((await open({ name: "old-case" })).practice).not.toBeNull();
});

it("says what a progress file really brought", async () => {
  const app = await open();
  const [a, b] = cards;
  const rec = { due: T, last: T - DAY, stability: 3, difficulty: 5, interval: 1, reps: 1, lapses: 0, recallDays: 1, lastRecall: "2026-12-22", right: 1, wrong: 0, started: "2026-12-22" };
  const file = (ids: string[], flags: string[]) => JSON.stringify({ app: "anatomy-revision", version: 1, records: ids.map((id) => ({ id, ...rec })), flags });
  expect(app.importProgress(file([a!.id, "msk:from-the-future"], []))).toEqual({ brought: 1, kept: 0, flagged: 0 });
  expect(app.importProgress(file([a!.id], [b!.id]))).toEqual({ brought: 0, kept: 1, flagged: 1 });
  expect(app.records.has("msk:from-the-future")).toBe(true);
});

it("puts a card back exactly as it was when an answer is taken back", async () => {
  const app = await open({ name: "undo" });
  app.begin();
  const was = structuredClone({ records: [...app.records], session: app.session });
  answer(app, false);
  app.takeBack();
  expect({ records: [...app.records], session: app.session }).toEqual(was);
  await saved();
  expect((await open({ name: "undo" })).session).toEqual(was.session);
});

it("doesn't put a card off for a right tap that a hint gave away", async () => {
  const app = await open();
  const ids = () => app.run!.steps.map((x) => x.id);
  app.practiseFrom({ ...app.filter, topics: ["shoulder"] }, "label");
  answer(app);
  const id = ids()[0]!;
  const before = app.records.get(id)!;
  expect(before.right).toBe(1);
  app.practiseFrom({ ...app.filter, topics: ["shoulder"] }, "label");
  while (app.current!.id !== id) answer(app);
  app.pick(id, true);
  expect(app.current!.right).toBe(true);
  expect(app.records.get(id)).toEqual(before);
});

it("gives one go a day at Pulse, which only touches cards already met and survives being walked away from", async () => {
  const { deal, encode, decode } = await import("../src/pulse");
  const T4 = new Date(2026, 11, 24, 19).getTime();
  let t = T4;
  const app = await open({ name: "pulse", now: () => t });
  const asked = deal("2026-12-24");
  const wrong = (i: number) => asked[i]!.options.find((o) => o !== asked[i]!.id)!;
  app.startPulse();
  const day = () => app.pulse.days["2026-12-24"]!;
  app.answerPulse("2026-12-24", asked[0]!, asked[0]!.id);
  expect(day().hits, "nothing counts before the first picture").toHaveLength(0);
  t += 3000 + 1500;
  app.answerPulse("2026-12-24", asked[0]!, asked[0]!.id);
  t += 200;
  app.answerPulse("2026-12-24", asked[1]!, asked[1]!.id);
  expect(day().hits, "nor while the last answer is still up").toHaveLength(1);
  t += 1000;
  app.answerPulse("2026-12-24", asked[1]!, wrong(1));
  expect(day().hits.map((h) => [h.t, h.right])).toEqual([[15, true], [27, false]]);

  // Closed halfway. Opened later, the go is over, and there isn't another.
  await new Promise((r) => setTimeout(r, 20));
  t += HOUR;
  const later = await open({ name: "pulse", now: () => t, hash: "#/pulse" });
  later.endPulse();
  expect(later.pulse.days["2026-12-24"]).toMatchObject({ over: true, hits: [{ right: true }, { right: false }] });
  expect(later.records.size).toBe(0);
  const before = later.pulse;
  later.startPulse();
  later.endPulse();
  expect(later.pulse).toBe(before);

  // Its own score coming back isn't somebody else's. A real one is kept, and a mangled one is turned away.
  const mine = later.pulse.days["2026-12-24"]!;
  const arrive = async (hash: string) => (await new Promise((r) => setTimeout(r, 20)), open({ name: "pulse", now: () => t, hash }));
  expect((await arrive(`#/pulse/2026-12-24/${encode(mine, later.pulse.tag)}`)).pulse.theirs).toEqual({});
  const tag = later.pulse.tag === "zzz" ? "zzy" : "zzz";
  const got = await arrive(`#/pulse/2026-12-24/${encode(mine, tag)}`);
  expect(decode(got.pulse.theirs["2026-12-24"]!)!.hits).toHaveLength(2);
  expect([got.sent, location.hash]).toEqual(["2026-12-24", "#/pulse"]);
  for (const bad of ["2026-12-24/nope!", "2026-12-25/abczzz", "soon/abczzz", "2026-12-24"]) expect((await arrive(`#/pulse/${bad}`)).sent, bad).toBe("broken");
});
