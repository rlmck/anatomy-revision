import type { Card } from "./content";
import { dayKey } from "./dates";
import { MAX_NEW, newPerDay } from "./pace";
import { isDue, type Rec, recallNow } from "./schedule";

export interface Step {
  kind: "review" | "new" | "quiz";
  /** Empty for a quiz question that hasn't been chosen yet. */
  id: string;
  /** The side shown first. */
  side: "term" | "definition";
  options?: string[];
  picked?: string;
  right?: boolean;
}

export interface Session {
  day: string;
  /** True for "Another 10 minutes". */
  more: boolean;
  steps: Step[];
  pos: number;
  finished: boolean;
}

export type Records = ReadonlyMap<string, Rec>;
type Random = () => number;

const SECONDS = { review: 12, new: 30, quiz: 12 };
const FIFTEEN_MINUTES = 900;
const TEN_MINUTES = 600;
/** Even a day full of new cards leaves room for this many reviews. */
const MIN_REVIEWS = 15;
/** The most reviews in a day's session. Anything over it waits for a later day, and nothing is said about it. */
export const MAX_REVIEWS = 40;
const QUIZ = 8;

export function shuffle<T>(list: readonly T[], random: Random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const order = (c: Card) => (c.tier === "core" ? (c.rank ?? 1e4) : 1e6);

export interface Counts {
  /** Core cards that hadn't been started when today began. */
  coreAtDayStart: number;
  startedToday: number;
  fresh: Card[];
}

export function counts(cards: readonly Card[], recs: Records, today: string): Counts {
  const fresh = cards.filter((c) => !recs.has(c.id)).sort((a, b) => order(a) - order(b));
  const started = cards.filter((c) => recs.get(c.id)?.started === today);
  return {
    fresh,
    startedToday: started.length,
    coreAtDayStart: [...fresh, ...started].filter((c) => c.tier === "core").length,
  };
}

export function buildSession(cards: readonly Card[], recs: Records, now: number, more: boolean, random: Random = Math.random): Session {
  const today = dayKey(now);
  const { fresh, startedToday, coreAtDayStart } = counts(cards, recs, today);
  const met = cards.filter((c) => recs.has(c.id));
  let seconds = (more ? TEN_MINUTES : FIFTEEN_MINUTES) - QUIZ * SECONDS.quiz;

  const quota = coreAtDayStart > 0 ? newPerDay(coreAtDayStart, today) : newPerDay(fresh.length + startedToday, "9999-12-31");
  const newCount = Math.max(0, more ? Math.min(8, MAX_NEW - startedToday) : quota - startedToday);
  const news = fresh.slice(0, newCount);
  seconds -= news.length * SECONDS.new;

  const room = Math.max(MIN_REVIEWS, Math.min(MAX_REVIEWS, Math.floor(seconds / SECONDS.review)));
  const notToday = met.filter((c) => dayKey(recs.get(c.id)!.last) !== today);
  let reviews = notToday
    .filter((c) => isDue(recs.get(c.id)!, today))
    .sort((a, b) => order(a) - order(b) || recs.get(a.id)!.due - recs.get(b.id)!.due)
    .slice(0, room);
  // Nothing due and nothing new still leaves something worth doing: whatever is closest to being forgotten.
  if (reviews.length + news.length < 8)
    reviews = [
      ...reviews,
      ...notToday
        .filter((c) => !reviews.includes(c))
        .sort((a, b) => recallNow(recs.get(a.id)!, now) - recallNow(recs.get(b.id)!, now))
        .slice(0, 12 - reviews.length - news.length),
    ];

  const side = (): Step["side"] => (random() < 0.5 ? "term" : "definition");
  const steps: Step[] = [
    ...shuffle(reviews, random).map((c): Step => ({ kind: "review", id: c.id, side: side() })),
    ...news.map((c): Step => ({ kind: "new", id: c.id, side: side() })),
  ];
  const questions = Math.min(QUIZ, new Set([...met.map((c) => c.id), ...news.map((c) => c.id)]).size);
  for (let i = 0; i < questions; i++) steps.push({ kind: "quiz", id: "", side: "term" });
  return { day: today, more, steps, pos: 0, finished: steps.length === 0 };
}

/** Fills in the quiz round once the cards before it are answered, so anything missed comes straight back. */
export function chooseQuiz(s: Session, cards: readonly Card[], recs: Records, now: number, random: Random = Math.random): Session {
  const slots = s.steps.filter((x) => x.kind === "quiz").length;
  const asked = s.steps.filter((x) => x.kind !== "quiz");
  const live = new Set(cards.map((c) => c.id));
  const missed = shuffle(asked.filter((x) => x.right === false), random);
  const known = shuffle(asked.filter((x) => x.right !== false), random);
  const others = [...recs.values()].filter((r) => live.has(r.id)).sort((a, b) => recallNow(a, now) - recallNow(b, now));
  const ids = [...new Set([...missed, ...known, ...others].map((x) => x.id))].filter((id) => live.has(id)).slice(0, slots);
  const quiz = shuffle(ids, random).map((id): Step => {
    const card = cards.find((c) => c.id === id)!;
    return { kind: "quiz", id, side: random() < 0.5 ? "term" : "definition", options: options(card, cards, random) };
  });
  return { ...s, steps: [...asked, ...quiz] };
}

/**
 * Three wrong options and the right one. The most likely confusion is always there, and the other two vary so the same
 * question doesn't always look the same. The content rules make sure a card names at least three.
 */
export function options(card: Card, cards: readonly Card[], random: Random = Math.random): string[] {
  const live = new Set(cards.map((c) => c.id));
  const named = (card.confuse ?? []).filter((id) => live.has(id) && id !== card.id);
  const wrong = [...named.slice(0, 1), ...shuffle(named.slice(1, 5), random)].slice(0, 3);
  return shuffle([card.id, ...wrong], random);
}

/** Rounded up to the next five, because a precise figure would only be wrong. */
export const minutes = (s: Session) => Math.min(15, Math.ceil(s.steps.reduce((n, x) => n + SECONDS[x.kind], 0) / 300) * 5);

export const remaining = (s: Session, kind: Step["kind"]) => s.steps.slice(s.pos).filter((x) => x.kind === kind).length;
