import casesJson from "../content/cases.json";
import gamesJson from "../content/games.json";
import vivaJson from "../content/viva.json";
import { cardById } from "./content";
import { DAY, dayKey } from "./dates";
import { decksIn, type Filter, inScope } from "./practice";
import { type Records, shuffle as mix } from "./session";

/* ---------- what's in the content files ---------- */

/** Where a fact comes from: checked cards, and pages opened for anything the cards don't say. */
interface Sourced {
  from: string[];
  src?: string[];
}
export interface CaseStep extends Sourced {
  /** What kind of thinking it asks for: "Which structure", "Which nerve". */
  h: string;
  /** Something new learnt about the patient before this question. */
  more?: string;
  q: string;
  options?: { t: string; ok?: true; why: string }[];
  /** Answered by tapping the picture instead of choosing words. */
  tap?: { scene: string; id: string };
  /** The answer in a few words, for the chain at the end. */
  short: string;
  say: string;
  pic?: string;
  move?: string;
  /** The card this counts towards. */
  card: string;
}
export interface Case {
  id: string;
  deck: string;
  title: string;
  who: string;
  story: string;
  pic: string;
  steps: CaseStep[];
  end: Sourced & { t: string };
}

/** Two columns of facts. Match pairs them up, and Blitz says one as a sentence that's true or false. */
export interface Pairs {
  id: string;
  deck: string;
  name: string;
  ask: string;
  /** Pictures of the left column, where they don't give the answer away. */
  pics?: true;
  say: string;
  /** `also` lists other right-hand sides that would be true too, so they're never offered as wrong. */
  pairs: { card: string; a: string; b: string; also?: string[] }[];
}
export interface Sort {
  id: string;
  deck: string;
  name: string;
  ask: string;
  pics?: true;
  groups: string[];
  items: { card: string; t: string; g: number }[];
}
export interface Order {
  id: string;
  deck: string;
  name: string;
  ask: string;
  steps: { card: string; t: string; pic?: string }[];
}
export interface Viva extends Sourced {
  id: string;
  deck: string;
  card: string;
  q: string;
  points: string[];
  why: { q: string; a: string };
}

export const cases = casesJson as Case[];
export const caseById = new Map(cases.map((c) => [c.id, c]));
export const { pairs, sorts, orders } = gamesJson as unknown as { pairs: Pairs[]; sorts: Sort[]; orders: Order[] };
export const vivas = vivaJson as Viva[];

export type GameName = "match" | "blitz" | "sort" | "order";
export type GameSet = Pairs | Sort | Order;
export const GAMES: Record<GameName, { name: string; how: string; sets: readonly GameSet[] }> = {
  match: { name: "Match", how: "Pair them up. Beat your own best time.", sets: pairs },
  blitz: { name: "Blitz", how: "60 seconds of quick true or false.", sets: pairs },
  sort: { name: "Sort it", how: "Send each one to the group it belongs in.", sets: sorts },
  order: { name: "In order", how: "What comes first, and what comes next?", sets: orders },
};
export const GAME_NAMES = Object.keys(GAMES) as GameName[];

const byId = new Map<string, Case | GameSet | Viva>([...cases, ...pairs, ...sorts, ...orders, ...vivas].map((x) => [x.id, x]));
export const setOf = <T extends Case | GameSet | Viva>(id: string | undefined) => byId.get(id ?? "") as T | undefined;

/** Every card a case or a game asks about. */
export function cardsIn(x: Case | GameSet): string[] {
  if ("pairs" in x) return x.pairs.map((p) => p.card);
  if ("items" in x) return x.items.map((p) => p.card);
  return x.steps.map((p) => p.card);
}

/* ---------- what's about the subject and topics chosen ---------- */

/** A game is about a topic if this much of it is. Less, and choosing the knee would bring up sets with one question on it. */
const ENOUGH = 0.25;
export function setFits(f: Filter, s: GameSet): boolean {
  if (!f.topics.length) return !f.deck || s.deck === f.deck;
  const ids = [...new Set(cardsIn(s))];
  return ids.filter((id) => f.topics.includes(cardById.get(id)!.topic)).length / ids.length >= ENOUGH;
}
export const setsFor = (f: Filter, game: GameName) => GAMES[game].sets.filter((s) => setFits(f, s));

/** Cases are only ever narrowed to a subject. Finding one under "Plexuses and peripheral nerves" would give away what's wrong. */
export function casesFor(f: Filter): Case[] {
  const decks = decksIn(f);
  return cases.filter((c) => !decks.length || decks.includes(c.deck));
}

export const vivasFor = (f: Filter): Viva[] => vivas.filter((v) => inScope(f, { deck: v.deck, topic: cardById.get(v.card)!.topic }));

/* ---------- which one next ---------- */

export interface Played {
  times: number;
  last: number;
  /** Seconds for Match, where less is better. Otherwise how many were right. */
  best?: number;
}
export type PlayedMap = Readonly<Record<string, Played>>;
export const gameKey = (game: GameName, set: string) => `${game}/${set}`;

const share = (x: Case | GameSet, recs: Records) => {
  const ids = [...new Set(cardsIn(x))];
  return ids.filter((id) => recs.has(id)).length / ids.length;
};

/** The case done longest ago, or never. Among those, the one about cards most of which have been met. */
export function nextCase(recs: Records, played: PlayedMap, not?: string, from: readonly Case[] = cases): string {
  return [...from].filter((c) => c.id !== not || from.length === 1).sort((a, b) => (played[a.id]?.last ?? 0) - (played[b.id]?.last ?? 0) || share(b, recs) - share(a, recs))[0]!.id;
}

/** A set isn't picked again within this long if there's a fair choice of others. */
const SOON = 3.5 * DAY;
/** The game played longest ago, as long as it has a set about cards that have been met. Then the best set in it, other than `not`. */
export function nextGame(recs: Records, played: PlayedMap, random: () => number, only?: GameName, not?: string, fits: (s: GameSet) => boolean = () => true): { game: GameName; set: string } {
  const at = (game: GameName, set: string) => played[gameKey(game, set)]?.last ?? 0;
  // Match and Blitz share their sets, and the same facts two evenings running are dull in either.
  const seen = (set: string) => Math.max(...GAME_NAMES.map((g) => at(g, set)));
  const all = (only ? [only] : GAME_NAMES).map((game) => {
    const sets = GAMES[game].sets.filter(fits).filter((s, _, l) => s.id !== not || l.length === 1).map((s) => ({ id: s.id, share: share(s, recs) }));
    return { game, sets, known: Math.max(...sets.map((s) => s.share)), last: Math.max(...sets.map((s) => at(game, s.id))), tie: random() };
  });
  const enough = Math.max(...all.map((g) => g.known)) * 0.6;
  const { game, sets } = all.filter((g) => g.known >= enough).sort((x, y) => x.last - y.last || y.known - x.known || x.tie - y.tie)[0]!;
  // One that's just been played waits its turn, unless nothing else is about cards that have been met.
  const latest = Math.max(...Object.values(played).map((p) => p.last), 0);
  const age = (id: string) => (seen(id) ? Math.min(0.5, sets.filter((x) => seen(x.id) > seen(id)).length * 0.15) - (latest - seen(id) < SOON ? 0.8 : 0) : 0.6);
  const score = new Map(sets.map((s) => [s.id, s.share * 1.6 + age(s.id) + random() * 0.05]));
  return { game, set: sets.reduce((x, y) => (score.get(y.id)! > score.get(x.id)! ? y : x)).id };
}

/* ---------- dealing a round ---------- */

export type Pair = Pairs["pairs"][number];
const fits = (x: Pair, b: string) => x.b === b || !!x.also?.includes(b);

export const PAIRS = 6;
/** Six pairs in which every left side has exactly one right side. Cards already met come first. */
export function dealPairs(set: Pairs, recs: Records, random: () => number): Pair[] {
  let best: Pair[] = [];
  // Some pairs rule out several others, so a deal can come up short. Then it's dealt again, to keep times comparable.
  for (let i = 0; i < 40 && best.length < PAIRS; i++) {
    const out: Pair[] = [];
    // One that has been met gives way after a while, if it's what is keeping the board short.
    const first = (p: Pair) => Number(recs.has(p.card) && (i < 20 || random() < 0.5));
    const list = mix(set.pairs, random).map((p) => [first(p), p] as const).sort((x, y) => y[0] - x[0]);
    for (const [, p] of list) if (out.length < PAIRS && !out.some((q) => q.a === p.a || fits(q, p.b) || fits(p, q.b))) out.push(p);
    if (out.length > best.length) best = out;
  }
  return mix(best, random);
}

export interface Claim {
  card: string;
  /** What's said, whether it's so, and what's really so. */
  t: string;
  ok: boolean;
  truth: string;
}
export const sentence = (set: Pairs, a: string, b: string) => {
  const s = set.say.replace("{a}", a).replace("{b}", b);
  return s.charAt(0).toUpperCase() + s.slice(1);
};
/** Every pair once, about half of them said wrongly with a right-hand side borrowed from its neighbours. */
export function dealClaims(set: Pairs, random: () => number): Claim[] {
  return mix(set.pairs, random).map((p): Claim => {
    const wrong = [...new Set(set.pairs.map((x) => x.b))].filter((b) => !fits(p, b));
    const ok = !wrong.length || random() < 0.5;
    const b = ok ? p.b : wrong[Math.floor(random() * wrong.length)]!;
    return { card: p.card, t: sentence(set, p.a, b), ok, truth: sentence(set, p.a, p.b) };
  });
}

export const SORTED = 10;
/** Ten at most, with something for every group. */
export function dealSort(set: Sort, recs: Records, random: () => number): Sort["items"] {
  const list = mix(set.items, random).sort((x, y) => Number(recs.has(y.card)) - Number(recs.has(x.card)));
  const first = set.groups.flatMap((_, g) => list.filter((x) => x.g === g).slice(0, 2));
  return mix([...first, ...list.filter((x) => !first.includes(x))].slice(0, SORTED), random);
}

/** Shuffled so that it never starts out already in order. */
export function dealOrder(set: Order, random: () => number): number[] {
  const right = set.steps.map((_, i) => i);
  let out = mix(right, random);
  while (out.filter((x, i) => x === i).length > right.length / 2) out = mix(right, random);
  return out;
}

export const VIVA = 6;
/** Spoken questions: cards met on another day first, then new ones, then whatever was answered today. */
export function dealViva(list: readonly Viva[], recs: Records, today: string, random: () => number): Viva[] {
  const place = (v: Viva) => {
    const r = recs.get(v.card);
    return !r ? 1 : dayKey(r.last) === today ? 2 : 0;
  };
  return mix(list, random).sort((a, b) => place(a) - place(b)).slice(0, VIVA);
}
