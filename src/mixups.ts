import json from "../content/mixups.json";
import { type Card, cardById } from "./content";
import { DAY } from "./dates";
import { guides } from "./guides";
import { hidden } from "./quiz";
import { recallNow } from "./schedule";
import { type Records, shuffle, type Step } from "./session";

/** Two cards that are easily taken for each other. */
interface Pair {
  a: string;
  b: string;
  /** The difference that matters. Missing where a guide already says it. */
  t?: string;
  /** Things true of one and not the other: the first list is about `a`, the second about `b`. */
  clues: [string[], string[]];
  /** Other cards the clues rest on. */
  from?: string[];
}
export const mixups = json as unknown as Pair[];

/** What the learner has really mixed up: how often, when, and when the two were last shown side by side. */
export interface Mixed {
  n: number;
  last: number;
  seen?: number;
}
export type MixedMap = Readonly<Record<string, Mixed>>;

export const pairKey = (a: string, b: string) => [a, b].sort().join("|");
const written = new Map(mixups.map((p) => [pairKey(p.a, p.b), p]));
const inGuides = new Map(Object.values(guides).flatMap((g) => g.mix.map((m) => [pairKey(m.a, m.b), m.t])));

/** Both sides of a pair, with what to say and what to ask. One nobody has written about is asked by its definitions. */
export function facing(key: string | undefined) {
  const own = written.get(key ?? "");
  const [x, y] = own ? [own.a, own.b] : (key ?? "").split("|");
  const [a, b] = [cardById.get(x ?? ""), cardById.get(y ?? "")];
  if (!a || !b || a === b) return null;
  return { a, b, t: own?.t ?? inGuides.get(key!) ?? "", clues: own?.clues ?? ([[a.definition], [b.definition]] as Pair["clues"]) };
}

/** Which sides can be asked about. A definition with a word of its own name in it, that the other name hasn't got, gives itself away. */
function fair(key: string): (0 | 1)[] {
  const { a, b } = facing(key)!;
  if (written.has(key)) return [0, 1];
  return ([0, 1] as const).filter((side) => hidden(side ? b : a, [side ? a : b], "definition") > 0);
}

/** Adds one to a pair's count. */
export const mixedUp = (mixed: MixedMap, a: string, b: string, now: number): MixedMap => {
  const key = pairKey(a, b);
  return facing(key) ? { ...mixed, [key]: { ...mixed[key], n: (mixed[key]?.n ?? 0) + 1, last: now } } : mixed;
};

export const MIX = 4;
/** Chooses the pairs: what has really been mixed up, then what's been met and is fading. No card is in two of them. */
export function choosePairs(recs: Records, mixed: MixedMap, now: number, random: () => number, most = MIX, fits: (c: Card) => boolean = () => true): string[] {
  const keys = new Set([...written.keys(), ...Object.keys(mixed).filter((k) => mixed[k]!.n > 0 && facing(k) && fair(k).length)]);
  const about = (key: string) => {
    const { a, b } = facing(key)!;
    return fits(a) || fits(b);
  };
  const score = (key: string) => {
    const { a, b } = facing(key)!;
    const met = [a, b].flatMap((c) => recs.get(c.id) ?? []);
    const m = mixed[key];
    // One seen in the last few days waits, unless it has gone wrong again since.
    const fresh = m?.seen && now - m.seen < 3.5 * DAY && m.last < m.seen ? 5 : 0;
    const early = ((a.rank ?? 700) + (b.rank ?? 700)) / 1400;
    return (m?.n ? 3 + Math.min(m.n, 5) * 0.3 : 0) + met.length * 0.8 + met.reduce((n, r) => n + 1 - recallNow(r, now), 0) - early * 0.8 - fresh + random() * 0.5;
  };
  const used = new Set<string>();
  return [...keys]
    .filter(about)
    .map((k) => [score(k), k] as const)
    .sort((x, y) => y[0] - x[0])
    .map(([, k]) => k)
    .filter((k) => {
      const ids = k.split("|");
      if (used.size >= most * 2 || ids.some((id) => used.has(id))) return false;
      for (const id of ids) used.add(id);
      return true;
    });
}

/** Each pair is shown and asked about once, and then again with a new clue after all the others. */
export function mixSteps(pairs: readonly string[], random: () => number): Step[] {
  const step = (pair: string, side: 0 | 1, clue: number, teach: boolean): Step => {
    const f = facing(pair)!;
    return { kind: "mix", id: (side ? f.b : f.a).id, side: "term", pair, clue, ...(teach && { teach }) };
  };
  const again: Step[] = [];
  const first = pairs.map((pair) => {
    const { clues } = facing(pair)!;
    const sides = fair(pair);
    const side = sides[Math.floor(random() * sides.length)]!;
    const clue = Math.floor(random() * clues[side].length);
    // Either side can come up again, as long as there's another clue for it, or the other side would be too easy.
    const next = sides.length < 2 || (clues[side].length > 1 && random() < 0.4) ? side : side ? 0 : 1;
    again.push(step(pair, next, next === side ? (clue + 1) % clues[side].length : Math.floor(random() * clues[next].length), false));
    return step(pair, side, clue, true);
  });
  return [...first, ...shuffle(again, random)];
}

/** Whether a saved step still makes sense in this version of the app. */
export const mixWorks = (s: Step) => {
  const f = facing(s.pair);
  return !!f && (s.id === f.a.id || s.id === f.b.id) && !!f.clues[s.id === f.a.id ? 0 : 1][s.clue ?? 0];
};
