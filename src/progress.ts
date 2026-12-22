import type { Card, Topic } from "./content";
import { isLearnt, type Rec, recallNow } from "./schedule";

type Records = ReadonlyMap<string, Rec>;

/** 0 not met yet, 1 met, 2 learnt. */
export type Level = 0 | 1 | 2;
export const levelOf = (rec: Rec | undefined, now: number): Level => (isLearnt(rec, now) ? 2 : rec ? 1 : 0);

/** A topic isn't rated until it has this many answers, because a couple of guesses say nothing. */
export const ENOUGH = 5;

export interface Strength {
  topic: Topic;
  answers: number;
  /** Share of answers that were right, 0 to 100, or null while there are too few to say. */
  percent: number | null;
  word: "Needs work" | "Getting there" | "Strong" | null;
}

const word = (p: number) => (p < 60 ? "Needs work" : p < 85 ? "Getting there" : "Strong");

/** Weakest first, then topics with too few answers to rate, then those not started. */
export function strengths(topics: readonly Topic[], cards: readonly Card[], recs: Records): Strength[] {
  const sums = new Map(topics.map((t) => [t.id, { right: 0, wrong: 0 }]));
  for (const c of cards) {
    const r = recs.get(c.id);
    const s = sums.get(c.topic);
    if (!r || !s) continue;
    s.right += r.right;
    s.wrong += r.wrong;
  }
  return topics
    .map((topic): Strength => {
      const { right, wrong } = sums.get(topic.id)!;
      const answers = right + wrong;
      const percent = answers < ENOUGH ? null : Math.round((100 * right) / answers);
      return { topic, answers, percent, word: percent === null ? null : word(percent) };
    })
    .sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101) || b.answers - a.answers);
}

/** Cards missed most, worst first. One that has since been learnt drops off. */
export const missedMost = (cards: readonly Card[], recs: Records, now: number) =>
  cards
    .flatMap((card) => {
      const rec = recs.get(card.id);
      return rec && rec.wrong > 0 && !isLearnt(rec, now) ? [{ card, wrong: rec.wrong, answers: rec.wrong + rec.right }] : [];
    })
    .sort((a, b) => b.wrong - a.wrong || b.wrong / b.answers - a.wrong / a.answers);

/**
 * Weak spots: every card missed and not yet learnt, and any other met card that has probably faded. The ones with the
 * worst record come first.
 */
export function weakSpots(cards: readonly Card[], recs: Records, now: number): Card[] {
  const missed = missedMost(cards, recs, now).map((m) => m.card);
  const faded = cards
    .filter((c) => recs.has(c.id) && !missed.includes(c) && recallNow(recs.get(c.id)!, now) < 0.8)
    .sort((a, b) => recallNow(recs.get(a.id)!, now) - recallNow(recs.get(b.id)!, now));
  return [...missed, ...faded];
}
