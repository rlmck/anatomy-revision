import type { Card } from "./content";
import { dayKey } from "./dates";
import { isShort, MAX_NEW, newPerDay, type Standing } from "./pace";
import type { Filter } from "./practice";
import { question } from "./quiz";
import { canLabel, labelSteps } from "./label";
import type { GameName } from "./play";
import { isDue, lastSeen, type Rec, recallNow } from "./schedule";

/** How a session asks. Mixed is flashcards with a quiz round at the end. */
export type Mode = "mixed" | "cards" | "quiz";

export interface Step {
  kind: "review" | "new" | "quiz" | "label" | "game" | "case" | "viva" | "mix";
  /** Set when a review or a new card is asked as multiple choice instead of a flashcard. */
  ask?: "quiz";
  /** Empty for a quiz question that hasn't been chosen yet. */
  id: string;
  /** The side shown first. */
  side: "term" | "definition";
  options?: string[];
  /** For Label it: which picture, and whether to name what the pointer shows or to tap what's named. */
  scene?: string;
  /** What the card's level was when this was answered, so the finish can show what changed. */
  was?: 0 | 1 | 2;
  how?: "name" | "tap";
  picked?: string;
  right?: boolean;
  /** For a game, a case or a spoken question: which one. Empty until it's reached. */
  set?: string;
  game?: GameName;
  /** For Mix-ups: which two, which clue, and whether they're shown side by side first. */
  pair?: string;
  clue?: number;
  teach?: boolean;
  /** What has been answered so far in a case, one for each of its steps. */
  picks?: string[];
  /** Which of a case's steps is showing. One past the last is the summary. */
  at?: number;
  /** How a game or a case went, card by card. */
  marks?: Mark[];
  /** How a game ended, so that it's still there after the app is reopened. */
  score?: Score;
}
export interface Mark {
  id: string;
  right: boolean;
}
export interface Score {
  right: number;
  all: number;
  /** For a game against the clock. */
  seconds?: number;
  /** Blitz without the clock, which can't be compared with a minute of it. */
  calm?: boolean;
  best?: boolean;
  /** What was got wrong, put right. */
  put: string[];
  /** Blitz only: every claim in the order it was answered. Missing on games finished before this was kept. */
  said?: Said[];
}
/** A claim in Blitz, whether it was true, and whether it was called rightly. */
export interface Said {
  t: string;
  ok: boolean;
  right: boolean;
  truth: string;
}

export interface Session {
  day: string;
  /** True for "Another 10 minutes". */
  more: boolean;
  /** Missing on sessions saved by the first release, which were all mixed. */
  mode?: Mode;
  /** True for a practice round of Label it. */
  label?: boolean;
  /** True for a round of spoken questions. */
  viva?: boolean;
  /** True when there's nobody else to ask the spoken questions. */
  solo?: boolean;
  /** True for a round of Mix-ups. */
  mix?: boolean;
  /** What a practice round covers. Missing on a daily session. */
  about?: string;
  /** The choices a practice round was made from, so another one can be made after the app is reopened. */
  filter?: Filter;
  steps: Step[];
  pos: number;
  finished: boolean;
}

export type Records = ReadonlyMap<string, Rec>;
type Random = () => number;

/** What each thing takes someone reading at a usual pace. Worked out from the words in it by tools/days.mjs. */
const SECONDS = { review: 12, new: 22, quiz: 12, label: 12, game: 50, case: 170, viva: 60, mix: 16 };
/** Meeting a new card as a quiz question is quicker than as a flashcard. */
const NEW_AS_QUIZ = 16;
const seconds = (s: Step) => (s.ask && s.kind === "new" ? NEW_AS_QUIZ : SECONDS[s.kind]);

export const isQuiz = (s: Step) => s.kind === "quiz" || s.ask === "quiz";
const FIFTEEN_MINUTES = 900;
const TEN_MINUTES = 600;
/** Even a day full of new cards leaves room for this many reviews. */
const MIN_REVIEWS = 15;
/** The most reviews in a day's session. Anything over it waits for a later day, and nothing is said about it. */
export const MAX_REVIEWS = 40;
const QUIZ = 4;
/** Structures to find on a picture in a mixed session, once there are enough met to ask about. */
const LABELS = 3;
/** The most quiz questions, when there are too few cards to fill the time. */
const MOST_QUIZ = 12;
/** Rounds chosen when they're reached, from what was met or missed before them. */
const isRound = (s: Step) => s.kind === "quiz" || s.kind === "label" || s.kind === "game" || s.kind === "case";
/** A mixed session ends with one game and one case. */
const ENDING: readonly Step[] = [
  { kind: "game", id: "", side: "term" },
  { kind: "case", id: "", side: "term" },
];
const ENDING_SECONDS = ENDING.reduce((n, x) => n + SECONDS[x.kind], 0);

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
  /** The core cards among them. */
  coreToday: number;
  fresh: Card[];
}

export function counts(cards: readonly Card[], recs: Records, today: string): Counts {
  const fresh = cards.filter((c) => !recs.has(c.id)).sort((a, b) => order(a) - order(b));
  const started = cards.filter((c) => recs.get(c.id)?.started === today);
  return {
    fresh,
    startedToday: started.length,
    coreToday: started.filter((c) => c.tier === "core").length,
    coreAtDayStart: [...fresh, ...started].filter((c) => c.tier === "core").length,
  };
}

/** Where things stand with the core cards, for the line that says so. */
export function standing(cards: readonly Card[], recs: Records, today: string, learnt: (id: string) => boolean): Standing {
  const core = cards.filter((c) => c.tier === "core");
  return {
    total: core.length,
    met: core.filter((c) => recs.has(c.id)).length,
    learnt: core.filter((c) => learnt(c.id)).length,
    metToday: counts(cards, recs, today).coreToday,
  };
}

export function buildSession(cards: readonly Card[], recs: Records, now: number, more: boolean, random: Random = Math.random, mode: Mode = "mixed"): Session {
  const today = dayKey(now);
  const { fresh, startedToday, coreToday, coreAtDayStart } = counts(cards, recs, today);
  const met = cards.filter((c) => recs.has(c.id));
  let slots = mode === "mixed" ? QUIZ : 0;
  const labels = mode === "mixed" ? labelSlots(met) : 0;
  let left = (more ? TEN_MINUTES : FIFTEEN_MINUTES) - slots * SECONDS.quiz - labels * SECONDS.label - (slots && ENDING_SECONDS);
  const eachNew = mode === "quiz" ? NEW_AS_QUIZ : SECONDS.new;

  const notToday = met.filter((c) => dayKey(lastSeen(recs.get(c.id)!)) !== today);
  const due = notToday.filter((c) => isDue(recs.get(c.id)!, today));
  const extras = coreAtDayStart === 0;
  // An extra card met in Practice doesn't take the place of a core one.
  const quota = extras ? newPerDay(fresh.length + startedToday, "9999-12-31") - startedToday : newPerDay(coreAtDayStart, today) - coreToday;
  const another = isShort(coreAtDayStart, today) ? 8 : Math.min(8, MAX_NEW - startedToday);
  // Once every core card has been met, the rest only fill what the reviews leave.
  const spare = extras ? Math.floor((left - due.length * SECONDS.review) / eachNew) : Infinity;
  const newCount = Math.max(0, Math.min(spare, more ? another : quota));
  const news = fresh.slice(0, newCount);
  left -= news.length * eachNew;

  const room = Math.max(more ? 0 : MIN_REVIEWS, Math.min(MAX_REVIEWS, Math.floor(left / SECONDS.review)));
  let reviews = due.sort((a, b) => order(a) - order(b) || recs.get(a.id)!.due - recs.get(b.id)!.due).slice(0, room);
  // Too little due still leaves something worth doing: whatever is closest to being forgotten. Extra time is for exactly that, so it's filled.
  const enough = more ? room : 12 - news.length;
  if (more || reviews.length + news.length < 8)
    reviews = [
      ...reviews,
      ...notToday
        .filter((c) => !reviews.includes(c))
        .sort((a, b) => recallNow(recs.get(a.id)!, now) - recallNow(recs.get(b.id)!, now))
        .slice(0, Math.max(0, enough - reviews.length)),
    ];
  // Everything met has been answered today already, so more of it is asked as questions.
  if (more && slots) slots = Math.min(MOST_QUIZ, slots + Math.max(0, Math.floor((left - reviews.length * SECONDS.review) / SECONDS.quiz)));

  // Everything met has been answered today. A mixed session still has its quiz round; the others go round again.
  if (!slots && !reviews.length && !news.length)
    reviews = [...met].sort((a, b) => lastSeen(recs.get(a.id)!) - lastSeen(recs.get(b.id)!)).slice(0, 12);

  const side = (): Step["side"] => (random() < 0.5 ? "term" : "definition");
  const steps: Step[] = [
    ...shuffle(reviews, random).map((c): Step => ({ kind: "review", id: c.id, side: side() })),
    ...news.map((c): Step => ({ kind: "new", id: c.id, side: side() })),
  ];
  for (let i = 0; i < labels; i++) steps.push({ kind: "label", id: "", side: "term" });
  const questions = Math.min(slots, new Set([...met.map((c) => c.id), ...news.map((c) => c.id)]).size);
  for (let i = 0; i < questions; i++) steps.push({ kind: "quiz", id: "", side: "term" });
  if (slots && steps.length) steps.push(...ENDING);
  return asking({ day: today, more, mode, steps, pos: 0, finished: steps.length === 0 }, cards, mode, random);
}

/** Puts every card from `pos` onwards the way the mode asks: as flashcards, or as multiple choice. */
function asking(s: Session, cards: readonly Card[], mode: Mode, random: Random): Session {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const steps = s.steps.map((x, i): Step => {
    if (i < s.pos || isRound(x) || x.kind === "mix") return x;
    const { ask: _, options: __, ...card } = x;
    return mode === "quiz" ? { ...card, ask: "quiz", ...question(byId.get(x.id)!, cards, random) } : card;
  });
  return { ...s, steps };
}

/** Changes how a session asks. What's been answered stays, and the rest is asked the new way. `labels` is how many Label it questions a mixed one has. */
export function changeMode(s: Session, mode: Mode, cards: readonly Card[], random: Random = Math.random, labels = 0): Session {
  // A question already answered but not yet moved on from is left as it is.
  const from = s.pos + (s.steps[s.pos]?.picked ? 1 : 0);
  const done = s.steps.slice(0, from);
  let rest = s.steps.slice(from);
  if (mode === "mixed") {
    const add = (kind: Step["kind"], n: number) => rest.push(...Array.from({ length: n }, (): Step => ({ kind, id: "", side: "term" })));
    if (!s.steps.some(isRound)) {
      add("label", labels);
      add("quiz", Math.min(QUIZ, s.steps.length));
    }
    // Mix-ups are there in place of a case.
    rest.push(...ENDING.filter((e) => !s.steps.some((x) => x.kind === e.kind || (x.kind === "mix" && e.kind === "case"))));
  } else {
    // The quiz round goes, unless its questions are all that's left. Then they're asked the new way.
    const cardsLeft = rest.filter((x) => !isRound(x));
    rest = cardsLeft.length ? cardsLeft : mode === "quiz" ? rest.filter((x) => x.kind === "quiz" || x.id).map((x): Step => (x.kind === "label" ? { kind: "review", id: x.id, side: "term" } : x)) : rest.filter((x) => x.id).map((x): Step => ({ kind: "review", id: x.id, side: x.side }));
  }
  // Nothing left that can be asked the other way, such as a case half done, so it stays.
  if (!rest.length) return { ...s, mode };
  const pos = s.pos;
  const next = asking({ ...s, pos: from, steps: [...done, ...rest] }, cards, mode, random);
  return { ...next, pos, mode };
}

/** Fills in the quiz round once the cards before it are answered, so anything missed comes straight back. */
export function chooseQuiz(s: Session, cards: readonly Card[], recs: Records, now: number, random: Random = Math.random): Session {
  const slots = s.steps.filter((x) => x.kind === "quiz").length;
  const start = s.steps.findIndex((x) => x.kind === "quiz");
  const asked = s.steps.filter((x) => x.kind !== "quiz");
  const found = s.steps.filter((x) => x.kind === "label");
  const live = new Set(cards.map((c) => c.id));
  const missed = shuffle(asked.filter((x) => x.right === false), random);
  const known = shuffle(asked.filter((x) => x.right !== false), random);
  const others = [...recs.values()].filter((r) => live.has(r.id)).sort((a, b) => recallNow(a, now) - recallNow(b, now));
  // What was just found on a picture isn't asked again straight away, unless it was missed.
  const got = new Set(found.filter((x) => x.right).map((x) => x.id));
  const ids = [...new Set([...missed, ...known, ...others].map((x) => x.id))].sort((a, b) => Number(got.has(a)) - Number(got.has(b))).filter((id) => live.has(id)).slice(0, slots);
  const quiz = shuffle(ids, random).map((id): Step => {
    return { kind: "quiz", id, ...question(cards.find((c) => c.id === id)!, cards, random) };
  });
  // The game and the case stay after it.
  return { ...s, steps: [...s.steps.slice(0, start), ...quiz, ...s.steps.slice(start).filter((x) => x.kind !== "quiz")] };
}

/** Fills in the Label it questions: what's due or was missed first, then whatever is closest to being forgotten. */
export function chooseLabels(s: Session, cards: readonly Card[], recs: Records, now: number, random: Random = Math.random): Session {
  const slots = s.steps.filter((x) => x.kind === "label").length;
  const live = new Set(cards.map((c) => c.id));
  const missed = s.steps.filter((x) => x.right === false).map((x) => x.id);
  const others = [...recs.values()].filter((r) => live.has(r.id)).sort((a, b) => recallNow(a, now) - recallNow(b, now)).map((r) => r.id);
  const chosen = labelSteps([...new Set([...missed, ...others])], slots, random);
  let i = 0;
  const steps = s.steps.flatMap((x): Step[] => (x.kind !== "label" ? [x] : chosen[i] ? [chosen[i++]!] : []));
  return { ...s, steps, finished: s.pos >= steps.length };
}
export const labelSlots = (met: readonly Card[]) => {
  const n = met.filter((c) => canLabel(c.id)).length;
  return n >= 3 ? Math.min(LABELS, n) : 0;
};

/** Rounded up to the next five, because a precise figure would only be wrong. A few seconds over 15 minutes is still 15, but a day with extra new cards says 20. */
export const minutes = (s: Session) => {
  const all = s.steps.reduce((n, x) => n + seconds(x), 0);
  return all > FIFTEEN_MINUTES + 60 ? 20 : Math.min(15, Math.ceil(all / 300) * 5);
};

export const remaining = (s: Session, kind: Step["kind"]) => s.steps.slice(s.pos).filter((x) => x.kind === kind).length;
