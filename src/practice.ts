import { type Card, topicById } from "./content";
import { dayKey } from "./dates";
import { weakSpots } from "./progress";
import { question } from "./quiz";
import { labelSteps } from "./label";
import { isDue, lastSeen, recallNow } from "./schedule";
import { type Mode, type Records, type Session, type Step, shuffle } from "./session";

export type Pool = "all" | "new" | "weak" | "flagged";
export type RoundMode = Exclude<Mode, "mixed"> | "label";

/** What the Practice screen is set to. No topics means the whole deck, and no deck means everything. */
export interface Filter {
  deck: string;
  topics: readonly string[];
  pool: Pool;
}
export const EVERYTHING: Filter = { deck: "", topics: [], pool: "all" };

/** Every subject the choices touch. None means all of them. */
export const decksIn = (f: Filter): string[] => (f.topics.length ? [...new Set(f.topics.flatMap((t) => topicById.get(t)?.deck ?? []))] : f.deck ? [f.deck] : []);
/** The one subject the choices are about, or "" if there's more than one. */
export const deckOf = (f: Filter) => {
  const all = decksIn(f);
  return all.length === 1 ? all[0]! : "";
};
/** Adds a topic to the choices or takes it out. One from another subject widens the choice to all of them. */
export function toggleTopic(f: Filter, id: string): Filter {
  const topics = f.topics.includes(id) ? f.topics.filter((t) => t !== id) : [...f.topics, id];
  return { ...f, topics, deck: topics.every((t) => topicById.get(t)?.deck === f.deck) ? f.deck : "" };
}
/** Whether a card is in the subject and topics chosen, whichever kind of card is wanted. */
export const inScope = (f: Filter, c: Pick<Card, "deck" | "topic">) => (!f.deck || c.deck === f.deck) && (!f.topics.length || f.topics.includes(c.topic));

/** Cards in a round. Short enough to finish on a train. */
export const ROUND = 12;

export function matching(f: Filter, cards: readonly Card[], recs: Records, flags: readonly string[], now: number): Card[] {
  const list = f.pool === "weak" ? weakSpots(cards, recs, now) : f.pool === "flagged" ? cards.filter((c) => flags.includes(c.id)) : f.pool === "new" ? cards.filter((c) => !recs.has(c.id)) : cards;
  return list.filter((c) => inScope(f, c));
}

export interface Round {
  /** The cards to pick from, worst first if they're weak spots. */
  from: readonly Card[];
  filter: Filter;
  mode: RoundMode;
  /** Shown when the round is finished, or left half done. */
  about: string;
}

/**
 * Picks a round. Cards not answered today come first: those that are due, then new ones in teaching order, then the
 * most faded. Weak spots keep their own order, worst first.
 */
export function buildRound({ from, filter, mode, about }: Round, cards: readonly Card[], recs: Records, now: number, random: () => number = Math.random): Session {
  const today = dayKey(now);
  const weak = filter.pool === "weak";
  const place = (c: Card): [group: number, within: number] => {
    const r = recs.get(c.id);
    if (!r) return [1, c.rank ?? 1e4];
    // Something missed today is still a weak spot today, so only a right answer sends those to the back.
    const settled = dayKey(lastSeen(r)) === today && (!weak || r.lastRecall === today || (r.at !== undefined && !r.slipped));
    if (settled) return [3, lastSeen(r)];
    return weak ? [0, 0] : [isDue(r, today) ? 0 : 2, recallNow(r, now)];
  };
  const picked = from
    .map((card) => ({ card, at: place(card) }))
    .sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1])
    .slice(0, ROUND);
  if (mode === "label") {
    const steps = labelSteps(from.map((card) => ({ card, at: place(card) })).sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]).map((x) => x.card.id), ROUND, random);
    return { day: today, more: false, mode: "mixed", label: true, about, filter, steps, pos: 0, finished: steps.length === 0 };
  }
  const steps = shuffle(picked, random).map(({ card: c }): Step => {
    const kind = recs.has(c.id) ? "review" : "new";
    return mode === "quiz" ? { kind, id: c.id, ask: "quiz", ...question(c, cards, random) } : { kind, id: c.id, side: random() < 0.5 ? "term" : "definition" };
  });
  return { day: today, more: false, mode, about, filter, steps, pos: 0, finished: steps.length === 0 };
}
