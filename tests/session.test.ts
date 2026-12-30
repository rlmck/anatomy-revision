import { expect, it } from "vitest";
import { type Card, cards as live } from "../src/content";
import { DAY } from "../src/dates";
import { buildRound, EVERYTHING } from "../src/practice";
import { question } from "../src/quiz";
import { quizFirst, type Rec, review } from "../src/schedule";
import { buildSession, changeMode, chooseQuiz, isQuiz, MAX_REVIEWS, minutes, type Session } from "../src/session";

const T = new Date(2026, 11, 23, 19).getTime();
const random = () => {
  let x = 7;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
const make = (n: number): Card[] =>
  Array.from({ length: n }, (_, i) => ({ id: `c:${i}`, deck: "d", topic: `t${i % 5}`, term: `T${i}`, definition: `D${i}`, explanation: "", tier: "core", rank: i + 1, source: "x", confuse: [1, 2, 3, 4].map((k) => `c:${(i + k) % n}`) }));
const started = (cards: Card[], days: number, knew = true) => new Map<string, Rec>(cards.map((c) => [c.id, review(undefined, c.id, knew, T - days * DAY)]));
const kinds = (s: Session) => ({ review: 0, new: 0, quiz: 0, ...Object.fromEntries(Object.entries(Object.groupBy(s.steps, (x) => x.kind)).map(([k, v]) => [k, v!.length])) });

it("opens with new cards in rank order and a quiz round on the first day", () => {
  const s = buildSession(make(300), new Map(), T, false, random());
  expect(kinds(s)).toEqual({ review: 0, new: 17, quiz: 4, game: 1, case: 1 });
  expect(s.steps.slice(0, 3).map((x) => x.id)).toEqual(["c:0", "c:1", "c:2"]);
});

it("caps a pile of 200 waiting reviews, and gets through all of them over the following days", () => {
  const cards = make(200);
  const recs = started(cards, 60);
  let day = 0;
  const seen = new Set<string>();
  while (seen.size < 200 && day < 10) {
    const now = T + day++ * DAY;
    const s = buildSession(cards, recs, now, false, random());
    const reviews = s.steps.filter((x) => x.kind === "review");
    expect(reviews.length).toBeLessThanOrEqual(MAX_REVIEWS);
    for (const r of reviews) {
      seen.add(r.id);
      recs.set(r.id, review(recs.get(r.id), r.id, true, now));
    }
  }
  expect(day).toBeLessThanOrEqual(7);
});

it("puts reviews first, then new cards, then the quiz", () => {
  const cards = make(100);
  const s = buildSession(cards, started(cards.slice(0, 30), 9), T, false, random());
  expect(s.steps.map((x) => x.kind).join(" ")).toMatch(/^(review )+(new )+(quiz ){4}game case$/);
});

it("doesn't hand out the day's new cards twice", () => {
  const cards = make(300);
  const recs = new Map(cards.slice(0, 17).map((c) => [c.id, review(undefined, c.id, true, T)]));
  expect(kinds(buildSession(cards, recs, T + 1000, false, random())).new).toBe(0);
  expect(kinds(buildSession(cards, recs, T + 1000, true, random())).new).toBe(3); // up to the daily 20
});

it("gives more new cards after missed days, and says it takes longer", () => {
  const s = buildSession(make(300), started(make(300).slice(0, 60), 9), T + 8 * DAY, false, random()); // 240 left in 10 days
  expect(kinds(s).new).toBe(24);
  expect(minutes(s)).toBe(20);
});

it("doesn't let extra cards met in Practice take the place of core ones", () => {
  const cards = make(300).map((c, i): Card => (i < 290 ? c : { ...c, tier: "extra" }));
  const recs = new Map(cards.slice(290).map((c) => [c.id, review(undefined, c.id, true, T)]));
  expect(kinds(buildSession(cards, recs, T + 1000, false, random())).new).toBe(17);
});

it("brings new cards in extra time when the days left aren't enough", () => {
  const cards = make(300);
  const now = T + 14 * DAY; // 6 January
  const recs = new Map(cards.slice(0, 25).map((c) => [c.id, review(undefined, c.id, true, now)]));
  expect(kinds(buildSession(cards, recs, now + 1000, false, random())).new).toBe(0);
  expect(kinds(buildSession(cards, recs, now + 1000, true, random())).new).toBe(8);
});

it("goes back to a full mixed session after a change of mind", () => {
  const cards = make(100);
  const s = buildSession(cards, started(cards.slice(0, 30), 9), T, false, random());
  const back = changeMode(changeMode(s, "cards", cards, random()), "mixed", cards, random(), 3);
  expect(kinds(back)).toMatchObject({ label: 3, quiz: 4, game: 1, case: 1 });
  // Extra time may have mix-ups in place of a case.
  const mix = { ...s, steps: s.steps.map((x) => (x.kind === "case" ? { ...x, kind: "mix" as const, id: "c:1" } : x)) };
  expect(kinds(changeMode(changeMode(mix, "quiz", cards, random()), "mixed", cards, random()))).not.toHaveProperty("case");
});

it("always has something to offer once a card has been met", () => {
  const cards = make(20);
  const s = buildSession(cards, started(cards, 1), T, false, random());
  expect(s.steps.length).toBeGreaterThan(8);
  const today = started(cards, 0);
  // Nothing is left to review or to meet, so the questions fill the time instead.
  expect(kinds(buildSession(cards, today, T + 1000, true, random()))).toEqual({ review: 0, new: 0, quiz: 12, game: 1, case: 1 });
});

it("fills another 10 minutes with whatever is closest to being forgotten", () => {
  const cards = make(100);
  const recs = new Map([...started(cards.slice(0, 80), 1), ...started(cards.slice(80), 0)]);
  const s = buildSession(cards, recs, T, true, random());
  expect(kinds(s).new).toBe(0);
  expect(kinds(s).review).toBeGreaterThan(20);
  expect(minutes(s)).toBe(10);
});

it("lets waiting reviews go before the extra cards once every core card has been met", () => {
  const all = make(120).map((c, i) => (i < 100 ? c : { ...c, tier: "extra", rank: undefined }) as Card);
  const news = (days: number) => kinds(buildSession(all, started(all.slice(0, 100), days), T, false, random())).new;
  expect(news(60)).toBe(0);
  expect(news(1)).toBeGreaterThan(0);
});

it("brings missed cards straight back in the quiz", () => {
  const cards = make(40);
  const s = buildSession(cards, new Map(), T, false, random());
  const answered = { ...s, steps: s.steps.map((x, i) => (x.kind === "new" ? { ...x, right: i % 2 === 0 } : x)) };
  const recs = new Map(s.steps.filter((x) => x.kind === "new").map((x) => [x.id, review(undefined, x.id, true, T)]));
  const quiz = chooseQuiz(answered, cards, recs, T, random()).steps.filter((x) => x.kind === "quiz");
  const missed = answered.steps.filter((x) => x.right === false).map((x) => x.id);
  expect(quiz.length).toBe(Math.min(4, recs.size));
  for (const id of missed.slice(0, 4)) expect(quiz.map((q) => q.id)).toContain(id);
  for (const q of quiz) expect(new Set(q.options).size).toBe(4);
});

it("asks everything the way that was chosen", () => {
  const cards = make(300);
  const recs = started(cards.slice(0, 40), 9);
  const flash = buildSession(cards, recs, T, false, random(), "cards");
  expect(flash.steps.some(isQuiz)).toBe(false);
  const quiz = buildSession(cards, recs, T, false, random(), "quiz");
  expect(quiz.steps.every((x) => isQuiz(x) && x.options!.length === 4)).toBe(true);
  for (const s of [flash, quiz]) {
    expect(kinds(s).new).toBe(15); // the day's new cards don't depend on how they're asked
    expect(minutes(s)).toBe(15);
  }
  // Everything answered already still gives another round.
  for (const mode of ["cards", "quiz"] as const) expect(buildSession(make(20), started(make(20), 0), T + 1000, true, random(), mode).steps).toHaveLength(12);
});

it("changes how the rest of a session is asked, and keeps what's done", () => {
  const cards = make(300);
  const s = buildSession(cards, started(cards.slice(0, 40), 9), T, false, random());
  const part = { ...s, pos: 5, steps: s.steps.map((x, i) => (i < 5 ? { ...x, right: true } : x)) };
  const quiz = changeMode(part, "quiz", cards, random());
  expect(quiz.steps.slice(0, 5)).toEqual(part.steps.slice(0, 5));
  expect(quiz.steps.slice(5).every(isQuiz)).toBe(true);
  expect(quiz.steps.map((x) => x.id)).toEqual(s.steps.filter((x) => x.id).map((x) => x.id));
  const back = changeMode(quiz, "mixed", cards, random());
  expect(kinds(back)).toEqual(kinds(s));
  expect(back.steps.filter((x) => x.id).some(isQuiz)).toBe(false);
});

it("can leave the quiz round for flashcards halfway through it", () => {
  const cards = make(40);
  const s = buildSession(cards, new Map(), T, false, random());
  const start = s.steps.findIndex((x) => x.kind === "quiz");
  const met = new Map(s.steps.slice(0, start).map((x) => [x.id, review(undefined, x.id, true, T)]));
  const q = chooseQuiz({ ...s, pos: start }, cards, met, T, random());
  const part = { ...q, pos: start + 2, steps: q.steps.map((x, i) => (i >= start && i <= start + 2 ? { ...x, picked: x.id, right: true } : x)) };
  const flash = changeMode(part, "cards", cards, random());
  expect(flash.steps).toHaveLength(s.steps.length);
  expect(flash.steps[start + 2]).toEqual(part.steps[start + 2]); // answered, and still on screen
  expect(flash.steps.slice(start + 3).some(isQuiz)).toBe(false);
});

it("fills a practice round with what's due, then new cards, then the most faded, and today's last", () => {
  const cards = make(30);
  const recs = new Map([...started(cards.slice(0, 4), 60), ...started(cards.slice(4, 10), 0)]);
  const round = (from: Card[]) => buildRound({ from, filter: EVERYTHING, mode: "cards", about: "x" }, cards, recs, T + 1000, random()).steps.map((x) => x.id).sort();
  expect(round(cards)).toEqual([0, 1, 2, 3, 10, 11, 12, 13, 14, 15, 16, 17].map((i) => `c:${i}`).sort());
  expect(round(cards.slice(0, 10))).toHaveLength(10);
  expect(buildRound({ from: [], filter: EVERYTHING, mode: "quiz", about: "x" }, cards, recs, T, random()).finished).toBe(true);
});

it("treats a new card got right in a quiz as met, not learnt", () => {
  const cards = make(300);
  const recs = new Map(cards.slice(0, 17).map((c) => [c.id, quizFirst(c.id, T)]));
  expect(kinds(buildSession(cards, recs, T + 1000, false, random(), "quiz")).new).toBe(0);
  expect(kinds(buildSession(cards, recs, T + DAY, false, random(), "quiz")).review).toBe(17);
});

it("gives every live card four different options, led by its own likely confusions", () => {
  for (const card of live) {
    const o = question(card, live, random()).options;
    expect(new Set(o).size, card.id).toBe(4);
    expect(o).toContain(card.id);
    for (const wrong of o.filter((id) => id !== card.id)) expect(card.confuse, card.id).toContain(wrong);
    const shown = o.map((id) => live.find((c) => c.id === id)!);
    expect(new Set(shown.map((c) => c.definition)).size, card.id).toBe(4);
  }
});
