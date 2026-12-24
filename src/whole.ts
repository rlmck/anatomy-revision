import { conditions, type Tab, TABS } from "./conditions";
import { cards } from "./content";
import { type MixedMap, mixups, pairKey } from "./mixups";
import { cases, GAME_NAMES, gameKey, GAMES, type PlayedMap } from "./play";
import type { Level } from "./progress";

export interface Count {
  done: number;
  all: number;
}
export interface Whole {
  /** 0 to 100. Only 0 before anything is done, and only 100 when everything is. */
  percent: number;
  /** Cards met. A card counts in full once it's learnt, and half until then. */
  cards: Count & { learnt: number };
  cases: Count;
  games: Count;
  mixups: Count;
  conditions: Count;
}

export const partKey = (condition: string, part: Tab) => `${condition}/${part}`;

const count = <T>(list: readonly T[], done: (x: T) => boolean): Count => ({ done: list.filter(done).length, all: list.length });
const games = GAME_NAMES.flatMap((g) => GAMES[g].sets.map((s) => gameKey(g, s.id)));

/**
 * How much of the whole app has been done, with every card, case, game, mix-up and condition worth the same. The
 * totals come from the content, so new content joins in by itself, and anything saved about content that has gone is left out.
 */
export function wholeApp(level: (id: string) => Level, played: PlayedMap, mixed: MixedMap, read: readonly string[]): Whole {
  const levels = cards.map((c) => level(c.id));
  const met = { ...count(levels, (l) => l > 0), learnt: count(levels, (l) => l === 2).done };
  const rest = {
    cases: count(cases, (c) => !!played[c.id]),
    games: count(games, (g) => !!played[g]),
    mixups: count(mixups, (p) => !!mixed[pairKey(p.a, p.b)]?.seen),
    conditions: count(conditions, (c) => TABS.every((t) => read.includes(partKey(c.id, t)))),
  };
  const others = Object.values(rest);
  const done = (met.done + met.learnt) / 2 + others.reduce((n, x) => n + x.done, 0);
  const all = met.all + others.reduce((n, x) => n + x.all, 0);
  return { percent: done ? Math.max(1, Math.floor((100 * done) / all)) : 0, cards: met, ...rest };
}
