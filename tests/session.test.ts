import { expect, it } from "vitest";
import { type Card, cards as live } from "../src/content";
import { DAY } from "../src/dates";
import { type Rec, review } from "../src/schedule";
import { buildSession, chooseQuiz, MAX_REVIEWS, options, type Session } from "../src/session";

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
  expect(kinds(s)).toEqual({ review: 0, new: 17, quiz: 8 });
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
  expect(s.steps.map((x) => x.kind).join(" ")).toMatch(/^(review )+(new )+(quiz ?)+$/);
});

it("doesn't hand out the day's new cards twice", () => {
  const cards = make(300);
  const recs = new Map(cards.slice(0, 17).map((c) => [c.id, review(undefined, c.id, true, T)]));
  expect(kinds(buildSession(cards, recs, T + 1000, false, random())).new).toBe(0);
  expect(kinds(buildSession(cards, recs, T + 1000, true, random())).new).toBe(3); // up to the daily 20
});

it("always has something to offer once a card has been met", () => {
  const cards = make(20);
  const s = buildSession(cards, started(cards, 1), T, false, random());
  expect(s.steps.length).toBeGreaterThan(8);
  const today = started(cards, 0);
  expect(kinds(buildSession(cards, today, T + 1000, true, random()))).toEqual({ review: 0, new: 0, quiz: 8 });
});

it("brings missed cards straight back in the quiz", () => {
  const cards = make(40);
  const s = buildSession(cards, new Map(), T, false, random());
  const answered = { ...s, steps: s.steps.map((x, i) => (x.kind === "new" ? { ...x, right: i % 2 === 0 } : x)) };
  const recs = new Map(s.steps.filter((x) => x.kind === "new").map((x) => [x.id, review(undefined, x.id, true, T)]));
  const quiz = chooseQuiz(answered, cards, recs, T, random()).steps.filter((x) => x.kind === "quiz");
  const missed = answered.steps.filter((x) => x.right === false).map((x) => x.id);
  expect(quiz.length).toBe(Math.min(8, recs.size));
  for (const id of missed.slice(0, 8)) expect(quiz.map((q) => q.id)).toContain(id);
  for (const q of quiz) expect(new Set(q.options).size).toBe(4);
});

it("gives every live card four different options, led by its own likely confusions", () => {
  for (const card of live) {
    const o = options(card, live, random());
    expect(new Set(o).size, card.id).toBe(4);
    expect(o).toContain(card.id);
    for (const wrong of o.filter((id) => id !== card.id)) expect(card.confuse, card.id).toContain(wrong);
    const shown = o.map((id) => live.find((c) => c.id === id)!);
    expect(new Set(shown.map((c) => c.definition)).size, card.id).toBe(4);
  }
});
