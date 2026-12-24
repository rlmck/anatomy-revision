import { expect, it } from "vitest";
import { cards } from "../src/content";
import { DAY } from "../src/dates";
import { choosePairs, facing, type MixedMap, mixedUp, mixSteps, mixups, mixWorks, pairKey } from "../src/mixups";
import { type Rec, review } from "../src/schedule";

const T = new Date(2026, 11, 23, 19).getTime();
const random = (seed = 7) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
const key = (a: string, b: string) => pairKey(a, b);
const ab = key("found:abduction", "found:adduction");

it("says how every pair differs, and asks things true of one side only", () => {
  for (const m of mixups) {
    const f = facing(key(m.a, m.b))!;
    expect(f.t.length, m.a).toBeGreaterThan(10);
    expect(new Set(f.clues.flat()).size).toBe(4);
  }
});

it("starts with what has really been mixed up, even a pair nobody has written about", () => {
  let mixed: MixedMap = {};
  mixed = mixedUp(mixed, "msk:sternum", "msk:clavicle", T);
  mixed = mixedUp(mixed, "found:adduction", "found:abduction", T);
  mixed = mixedUp(mixed, "found:abduction", "found:adduction", T);
  expect(mixed[ab]!.n).toBe(2);
  for (let seed = 1; seed < 20; seed++) {
    const pairs = choosePairs(new Map(), mixed, T, random(seed));
    expect(pairs).toHaveLength(4);
    expect(pairs.slice(0, 2).sort()).toEqual([ab, key("msk:sternum", "msk:clavicle")].sort());
    expect(new Set(pairs.flatMap((p) => p.split("|"))).size).toBe(8);
  }
});

it("never asks a side whose own definition names it", () => {
  // "Brain lobe that processes vision" can only be the lobe, but the cerebellum's side is fair.
  const lobe = mixedUp({}, "neuro:occipital-lobe", "neuro:cerebellum", T);
  for (let seed = 1; seed < 30; seed++) {
    const [pair] = choosePairs(new Map(), lobe, T, random(seed), 1);
    expect(pair).toBe(key("neuro:occipital-lobe", "neuro:cerebellum"));
    for (const s of mixSteps([pair!], random(seed))) expect(s.id).toBe("neuro:cerebellum");
  }
  // "Vertical plane" and "axis running front to back" both name themselves, so that pair isn't used at all.
  expect(choosePairs(new Map(), mixedUp({}, "found:sagittal-plane", "found:sagittal-axis", T), T, random(), 200)).not.toContain(key("found:sagittal-plane", "found:sagittal-axis"));
});

it("prefers cards that have been met, and leaves a pair alone for a few days once seen", () => {
  const recs = new Map<string, Rec>(cards.filter((c) => c.topic === "knee").map((c) => [c.id, review(undefined, c.id, true, T - 9 * DAY)]));
  const first = choosePairs(recs, {}, T, random());
  for (const p of first) expect(p).toMatch(/^msk:/);
  const seen: MixedMap = Object.fromEntries(first.map((p) => [p, { n: 0, last: 0, seen: T }]));
  expect(choosePairs(recs, seen, T + DAY, random()).filter((p) => first.includes(p))).toEqual([]);
});

it("shows each pair once, then asks again later with a clue that hasn't been used", () => {
  for (let seed = 1; seed < 40; seed++) {
    const steps = mixSteps(choosePairs(new Map(), {}, T, random(seed)), random(seed));
    expect(steps).toHaveLength(8);
    expect(steps.map((s) => !!s.teach)).toEqual([true, true, true, true, false, false, false, false]);
    for (const s of steps) expect(mixWorks(s)).toBe(true);
    expect(new Set(steps.map((s) => `${s.id} ${s.pair} ${s.clue}`)).size).toBe(8);
  }
  expect(mixWorks({ kind: "mix", id: "found:abduction", side: "term", pair: "gone:one|gone:two", clue: 0 })).toBe(false);
});
