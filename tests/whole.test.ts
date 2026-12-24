import { expect, it } from "vitest";
import { conditions, TABS } from "../src/conditions";
import { cards } from "../src/content";
import { mixups, pairKey } from "../src/mixups";
import { cases, GAME_NAMES, gameKey, GAMES } from "../src/play";
import { partKey, wholeApp } from "../src/whole";

const once = { times: 1, last: 1 };
const everyGame = GAME_NAMES.flatMap((g) => GAMES[g].sets.map((s) => gameKey(g, s.id)));
const played = Object.fromEntries([...cases.map((c) => c.id), ...everyGame].map((k) => [k, once]));
const mixed = Object.fromEntries(mixups.map((p) => [pairKey(p.a, p.b), { n: 0, last: 0, seen: 1 }]));
const read = conditions.flatMap((c) => TABS.map((t) => partKey(c.id, t)));
const all = cards.length + cases.length + everyGame.length + mixups.length + conditions.length;

it("is 0 only before anything is done, and 100 only when everything is", () => {
  expect(wholeApp(() => 0, {}, {}, []).percent).toBe(0);
  expect(wholeApp((id) => (id === cards[0]!.id ? 1 : 0), {}, {}, []).percent).toBe(1);
  expect(wholeApp(() => 2, played, mixed, read).percent).toBe(100);
  expect(wholeApp((id) => (id === cards[0]!.id ? 1 : 2), played, mixed, read).percent).toBe(99);
});

it("counts a card half when it's met and in full when it's learnt", () => {
  expect(wholeApp(() => 1, {}, {}, []).percent).toBe(Math.floor((50 * cards.length) / all));
  expect(wholeApp(() => 2, {}, {}, []).percent).toBe(Math.floor((100 * cards.length) / all));
});

it("counts each kind of thing, and nothing that isn't in the app", () => {
  const w = wholeApp(() => 0, { [cases[0]!.id]: once, "case:gone": once, [everyGame[0]!]: once }, { [pairKey(mixups[0]!.a, mixups[0]!.b)]: { n: 1, last: 1 } }, read.slice(0, TABS.length + 1));
  expect(w.cases).toEqual({ done: 1, all: cases.length });
  expect(w.games).toEqual({ done: 1, all: everyGame.length });
  // Mixed up in a quiz, but not yet looked at side by side.
  expect(w.mixups.done).toBe(0);
  expect(w.conditions).toEqual({ done: 1, all: conditions.length });
});
