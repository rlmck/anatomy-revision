import { expect, it } from "vitest";
import type { Card, Topic } from "../src/content";
import { DAY } from "../src/dates";
import { levelOf, missedMost, strengths, weakSpots } from "../src/progress";
import { type Rec, review } from "../src/schedule";

const T = new Date(2026, 11, 23, 19).getTime();
const topics: Topic[] = ["a", "b", "c", "d"].map((id) => ({ id, deck: "x", name: id, short: id }));
const cards = topics.flatMap((t) => [1, 2, 3].map((n): Card => ({ id: `${t.id}:${n}`, deck: "x", topic: t.id, term: `${t.id}${n}`, definition: "", explanation: "", tier: "core", source: "x" })));
const rec = (id: string, right: number, wrong: number, change: Partial<Rec> = {}): [string, Rec] => [id, { ...review(undefined, id, right >= wrong, T), right, wrong, ...change }];

it("rates a topic only once it has five answers, weakest first", () => {
  const recs = new Map([rec("a:1", 3, 1), rec("b:1", 2, 2), rec("b:2", 0, 1), rec("c:1", 9, 0)]);
  expect(strengths(topics, cards, recs).map((s) => [s.topic.id, s.percent, s.word, s.answers])).toEqual([
    ["b", 40, "Needs work", 5],
    ["c", 100, "Strong", 9],
    ["a", null, null, 4],
    ["d", null, null, 0],
  ]);
});

it("lists what's missed most, and drops a card once it's learnt", () => {
  const recs = new Map([rec("a:1", 5, 1), rec("a:2", 1, 3), rec("a:3", 3, 3), rec("b:1", 9, 4, { recallDays: 2 }), rec("b:2", 2, 0)]);
  expect(levelOf(recs.get("b:1"), T)).toBe(2);
  expect(missedMost(cards, recs, T).map((m) => m.card.id)).toEqual(["a:2", "a:3", "a:1"]);
  expect(weakSpots(cards, recs, T).map((c) => c.id)).toEqual(["a:2", "a:3", "a:1"]);
  // Left long enough, the others have faded and are worth practising too.
  expect(weakSpots(cards, recs, T + 200 * DAY)).toHaveLength(5);
});
