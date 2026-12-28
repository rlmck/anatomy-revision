import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import editions from "../content/pulse.json";
import { cardById } from "../src/content";
import { DAY, dayKey } from "../src/dates";
import plates from "../src/plates.json";
import { ASKS, deal, decode, type Edition, encode, type Go, isDay, message, MOST, nextAt, scoreOf, showing, sumOf, tally, trace } from "../src/pulse";

const days = Array.from({ length: 400 }, (_, i) => dayKey(new Date(2026, 11, 24, 12).getTime() + i * DAY));
const go = (hits: [number, boolean][], sum = "abc"): Go => ({ at: 0, sum, hits: hits.map(([t, right]) => ({ t, right, pick: "x" })), over: true });

it("never changes a list of questions that has started, or two people's scores can't be compared", () => {
  // Don't correct these. Add a new list to content/pulse.json, dated at least two weeks ahead, and its line here.
  const sealed: Record<string, string> = { "2026-12-24": "3abfb19efc17" };
  for (const e of editions) expect([e.from, createHash("sha256").update(JSON.stringify(e.items)).digest("hex").slice(0, 12)]).toEqual([e.from, sealed[e.from]]);
  expect(Object.keys(sealed)).toEqual(editions.map((e) => e.from));
});

it("deals the same questions for a day on every device", () => {
  expect(["2026-12-24", "2026-12-25", "2027-06-01"].map((d) => sumOf(deal(d)))).toEqual(["ch1", "rmb", "3sp"]);
  // A list that starts later changes nothing before it does.
  const later: Edition = { from: "2027-02-01", items: (editions as Edition[])[0]!.items.slice(0, 60) };
  const both = [...(editions as Edition[]), later];
  expect(deal("2027-01-31", both)).toEqual(deal("2027-01-31"));
  expect(deal("2027-02-01", both)).not.toEqual(deal("2027-02-01"));
});

it("asks fair questions, with one right answer and no repeats", () => {
  const places = [0, 0, 0, 0];
  for (const day of days) {
    const list = deal(day);
    expect(list).toHaveLength(MOST);
    expect(new Set(list.map((b) => b.id)).size).toBe(MOST);
    for (const b of list) {
      expect(ASKS[b.ask]).toBeTruthy();
      expect(new Set(b.options).size).toBe(4);
      places[b.options.indexOf(b.id)]!++;
    }
  }
  for (const n of places) expect(n / (days.length * MOST)).toBeCloseTo(0.25, 1);
});

it("has a card and a picture for every question, and brings none of the first 25 back within a week", () => {
  for (const { items } of editions as Edition[])
    for (const [ask, id, ...wrong] of items) {
      for (const x of [id!, ...wrong]) expect(cardById.has(x), x).toBe(true);
      const pic = (plates as unknown as Record<string, { at?: number[] }>)[id!];
      expect(pic, id).toBeTruthy();
      if (ask === "spot") expect(pic!.at, id).toBeTruthy();
      expect(wrong.length).toBeGreaterThanOrEqual(3);
      expect(wrong).not.toContain(id);
    }
  const first = days.slice(0, 7).flatMap((d) => deal(d).slice(0, 25).map((b) => b.id));
  expect(new Set(first).size).toBe(first.length);
});

it("says where in the body each picture is, in words that give nothing away", () => {
  const all = plates as unknown as Record<string, { f: string; from?: { say: string; az: number; at: number[]; r: number } }>;
  const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !["the", "and", "from"].includes(w));
  for (const { items } of editions as Edition[])
    for (const [, id, ...wrong] of items) {
      const from = all[id!]!.from!;
      expect(from?.say, id).toMatch(/^[A-Z].+, (from|straight) \w+/);
      expect(all[`figure-${from.az}`]?.f, id).toBeTruthy();
      for (const v of from.at) expect(v > 0 && v < 1, id).toBe(true);
      // Not even part of a word: "front" would point to the frontal bone.
      for (const said of words(from.say)) for (const x of [id!, ...wrong]) for (const w of words(cardById.get(x)!.term)) expect(w.startsWith(said) || said.startsWith(w), `${id}: "${from.say}" and ${x}`).toBe(false);
    }
});

it("sends a score that reads back the same and says nothing about the questions", () => {
  const mine = go([[0, true], [21, true], [40, false], [600, true]]);
  const code = encode(mine, "me1");
  expect(decode(code)).toEqual({ sum: "abc", tag: "me1", hits: mine.hits.map(({ t, right }) => ({ t, right })) });
  expect(code).toHaveLength(6 + 8);
  const text = message("2026-12-24", mine, "https://x.test/#/pulse");
  expect(text).toBe("Pulse, 24 December: 3 beats in a minute\n❤️❤️💔❤️\nSame questions, one go. Beat it: https://x.test/#/pulse");
  for (const bad of ["", "abc", "abcme1a", "ABCDEF", "abcme1zzzz", `abcme1${"01".repeat(61)}`, "abcme1<b"]) expect(decode(bad), bad).toBeNull();
  expect(isDay("2026-12-24")).toBe(true);
  for (const bad of ["2026-02-31", "2026-13-01", "today", ""]) expect(isDay(bad), bad).toBe(false);
});

it("only counts days won when both had the same questions", () => {
  const a = go([[10, true], [20, true]]);
  const code = (hits: [number, boolean][], sum = "abc") => encode(go(hits, sum), "you");
  expect(tally({ tag: "me1", days: { a, b: a, c: a, d: a }, theirs: { a: code([[9, true]]), b: code([[9, true], [12, true], [15, true]]), c: code([[9, true]], "xyz") } })).toEqual({ you: 1, them: 1, days: 2 });
  expect(scoreOf(a.hits)).toBe(2);
});

it("draws a trace that only ever moves forwards", () => {
  const xs = (hits: [number, boolean][], until?: number) => [...trace(go(hits).hits, until).matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1]));
  for (const x of [xs([[0, true], [12, false], [300, true], [600, true]]), xs([], 40), xs([[100, true]], 101)]) expect(x).toEqual([...x].sort((p, q) => p - q));
});

it("waits exactly as long after every answer, whatever fraction of a second it came at", () => {
  for (const ms of [1000, 1001, 1049, 1099]) {
    const hit = (right: boolean): Go => ({ at: 5000, sum: "abc", hits: [{ t: Math.floor(ms / 100), ms, right, pick: "x" }] });
    expect(nextAt(hit(true)) - 5000 - ms).toBe(350);
    expect(nextAt(hit(false)) - 5000 - ms).toBe(2000);
  }
});

it("leaves everything as it was when the minute ends", () => {
  const at = (ms: number, right = true): Go => ({ at: 0, sum: "abc", hits: [{ t: 10, ms: 1000, right: true, pick: "a" }, { t: Math.floor(ms / 100), ms, right, pick: "b" }] });
  // Nobody answered the third, so it's still the third, and it isn't marked.
  for (const now of [58_000, 59_999, 60_000, 61_000]) expect(showing(at(50_000), now), String(now)).toEqual({ at: 2, answer: undefined });
  // An answer in the last moment counted, so it stays up, marked, to the end.
  for (const right of [true, false]) for (const now of [59_950, 60_000, 60_900]) expect(showing(at(59_900, right), now)).toMatchObject({ at: 1, answer: { right } });
  expect(showing({ at: 0, sum: "abc", hits: [] }, 61_000)).toEqual({ at: 0, answer: undefined });
});
