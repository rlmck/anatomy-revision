import { describe, expect, it } from "vitest";
import { cardById, decks } from "../src/content";
import { DAY } from "../src/dates";
import { cases, casesFor, cardsIn, dealClaims, dealOrder, dealPairs, dealSort, dealViva, GAME_NAMES, GAMES, gameKey, nextCase, nextGame, orders, pairs, type PlayedMap, setOf, setsFor, sorts, vivas, vivasFor } from "../src/play";
import { EVERYTHING, toggleTopic } from "../src/practice";
import { quizRight, type Rec, review, slip } from "../src/schedule";

const T = new Date(2026, 11, 23, 19).getTime();
const random = (seed = 7) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
const met = (ids: string[], at = T - 9 * DAY) => new Map<string, Rec>(ids.map((id) => [id, review(undefined, id, true, at)]));

describe("Match", () => {
  it("never deals a board with two right partners for anything", () => {
    for (const set of pairs)
      for (let seed = 1; seed < 80; seed++) {
        const six = dealPairs(set, seed % 2 ? new Map() : met(set.pairs.filter((_, i) => (i + seed) % 3).map((p) => p.card)), random(seed));
        expect(six.length, set.id).toBe(6);
        for (const p of six) expect(six.filter((q) => q.b === p.b || p.also?.includes(q.b)), `${set.id}: ${p.a}`).toEqual([p]);
      }
  });
  it("asks first about what's been met", () => {
    const ids = pairs[0]!.pairs.slice(0, 1).map((p) => p.card);
    expect(dealPairs(pairs[0]!, met(ids), random()).map((p) => p.card)).toContain(ids[0]);
  });
});

it("Blitz never calls something true false", () => {
  for (const set of pairs)
    for (let seed = 1; seed < 20; seed++)
      for (const c of dealClaims(set, random(seed))) {
        const p = set.pairs.find((x) => x.card === c.card && c.truth.toLowerCase().includes(x.a.toLowerCase()))!;
        if (!c.ok) for (const b of [p.b, ...(p.also ?? [])]) expect(c.t.toLowerCase()).not.toBe(set.say.replace("{a}", p.a).replace("{b}", b).toLowerCase());
        expect(c.t === c.truth).toBe(c.ok);
      }
});

it("Sort it has something for every group, and In order never starts in order", () => {
  for (const set of sorts) {
    const deal = dealSort(set, new Map(), random());
    expect(new Set(deal.map((x) => x.g)).size).toBe(set.groups.length);
    expect(new Set(deal).size).toBe(deal.length);
  }
  for (const set of orders) for (let seed = 1; seed < 20; seed++) expect(dealOrder(set, random(seed)).some((x, i) => x !== i)).toBe(true);
});

it("picks another game, then another case, once one has been played", () => {
  let played: PlayedMap = {};
  const recs = met(GAME_NAMES.flatMap((g) => GAMES[g].sets.flatMap(cardsIn)));
  const seen = new Set<string>();
  for (let i = 0; i < GAME_NAMES.filter((g) => GAMES[g].sets.length).length; i++) {
    const { game, set } = nextGame(recs, played, random());
    expect(setOf(set)).toBeTruthy();
    seen.add(game);
    played = { ...played, [gameKey(game, set)]: { times: 1, last: T + i } };
  }
  expect(seen.size).toBe(GAME_NAMES.filter((g) => GAMES[g].sets.length).length);
  const order: string[] = [];
  for (let i = 0; i < cases.length; i++) {
    const id = nextCase(new Map(), played);
    order.push(id);
    played = { ...played, [id]: { times: 1, last: T + i } };
  }
  expect(new Set(order).size).toBe(cases.length);
});

it("doesn't bring the same facts back in another game the next evening", () => {
  const recs = met(GAME_NAMES.flatMap((g) => GAMES[g].sets.flatMap(cardsIn)));
  for (let seed = 1; seed < 20; seed++) {
    let played: PlayedMap = {};
    const rnd = random(seed);
    const last = new Map<string, number>();
    for (let day = 0; day < 20; day++) {
      const { game, set } = nextGame(recs, played, rnd);
      expect(day - (last.get(set) ?? -9), `${set} on day ${day}`).toBeGreaterThan(3);
      last.set(set, day);
      played = { ...played, [gameKey(game, set)]: { times: 1, last: T + day * DAY } };
    }
  }
});

it("chooses cases and games about cards that have been met", () => {
  for (const c of cases.slice(0, 6)) expect(nextCase(met(cardsIn(c)), {})).toSatisfy((id: string) => cardsIn(cases.find((x) => x.id === id)!).every((x) => cardsIn(c).includes(x)));
  for (const s of sorts.slice(0, 6)) {
    const { set } = nextGame(met(cardsIn(s)), {}, random(), "sort");
    const known = (id: string) => new Set(cardsIn(sorts.find((x) => x.id === id)!).filter((x) => cardsIn(s).includes(x))).size;
    expect(known(set)).toBeGreaterThan(0);
  }
});

it("asks aloud about cards met on another day before anything else", () => {
  const v = vivas[2]!;
  expect(dealViva(vivas, met([v.card]), "2026-12-23", random())[0]!.card).toBe(v.card);
  // One answered today waits until last.
  const some = vivas.slice(0, 7);
  const today = new Map([[v.card, review(undefined, v.card, true, T)]]);
  for (let seed = 1; seed < 20; seed++) expect(dealViva(some, today, "2026-12-23", random(seed)).map((x) => x.card)).not.toContain(v.card);
  expect(new Set(dealViva(vivas, new Map(), "2026-12-23", random())).size).toBe(Math.min(6, vivas.length));
});

it("brings a slip in a game back tomorrow without undoing what was learnt", () => {
  const rec = { ...review(undefined, "x", true, T - 20 * DAY), due: T + 12 * DAY, learnt: true } as Rec;
  const after = slip(rec, T);
  expect(after.due).toBe(T + DAY);
  expect({ ...after, due: 0, wrong: 0, at: 0 }).toEqual({ ...rec, due: 0, wrong: 0, at: 0, slipped: true });
  // One that was due already stays due.
  expect(slip({ ...rec, due: T - DAY }, T).due).toBe(T - DAY);
  expect(quizRight(after, T + 1)).not.toHaveProperty("slipped");
  expect(quizRight(rec, T).due).toBeGreaterThanOrEqual(rec.due);
});

it("counts every case, game and question towards cards that exist", () => {
  for (const x of [...cases, ...pairs, ...sorts, ...orders]) for (const id of cardsIn(x)) expect(cardById.has(id), id).toBe(true);
  for (const v of vivas) expect(cardById.has(v.card), v.card).toBe(true);
});

it("narrows games, cases and questions to what's chosen", () => {
  expect(setsFor(EVERYTHING, "sort")).toHaveLength(sorts.length);
  for (const deck of Object.keys(decks)) for (const g of GAME_NAMES) for (const s of setsFor({ ...EVERYTHING, deck }, g)) expect(s.deck).toBe(deck);
  const knee = { ...EVERYTHING, topics: ["knee"] };
  const about = (s: { id: string }) => cardsIn(sorts.find((x) => x.id === s.id)!).some((id) => cardById.get(id)!.topic === "knee");
  expect(setsFor(knee, "sort").length).toBeGreaterThan(0);
  expect(setsFor(knee, "sort").every(about)).toBe(true);
  // A topic could give a case's answer away, so it only narrows them to the subject.
  expect(casesFor(knee)).toEqual(cases.filter((c) => c.deck === "msk"));
  expect(vivasFor(knee).every((v) => cardById.get(v.card)!.topic === "knee")).toBe(true);
});

it("widens the choice when a topic from another subject is added", () => {
  const knee = toggleTopic({ ...EVERYTHING, deck: "msk" }, "knee");
  expect(knee).toMatchObject({ deck: "msk", topics: ["knee"] });
  expect(toggleTopic(knee, "heart")).toMatchObject({ deck: "", topics: ["knee", "heart"] });
  expect(toggleTopic(knee, "knee")).toMatchObject({ deck: "msk", topics: [] });
});
