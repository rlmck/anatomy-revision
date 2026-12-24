import { type Card as FsrsCard, createEmptyCard, fsrs, Rating, State } from "ts-fsrs";
import { DAY, dayKey } from "./dates";

/** What is saved for each card that has been answered at least once. Times are epoch milliseconds. */
export interface Rec {
  id: string;
  due: number;
  /** When it was last answered in full: recalled or not, or missed in a quiz. */
  last: number;
  stability: number;
  difficulty: number;
  interval: number;
  reps: number;
  lapses: number;
  /** Different days on which it was recalled without help since it was last missed. */
  recallDays: number;
  lastRecall: string | null;
  right: number;
  wrong: number;
  /** The study day it was first answered. */
  started: string;
  /** Set when a right quiz answer has already moved this due date, so it can't be moved twice. */
  nudged?: boolean;
  /** When it was last answered right in a quiz, or missed in a game, if that was later than `last`. */
  at?: number;
  /** Set when that last answer was a miss in a game. */
  slipped?: boolean;
}

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: false, enable_short_term: false });

const toFsrs = (r: Rec): FsrsCard => ({
  due: new Date(r.due),
  stability: r.stability,
  difficulty: r.difficulty,
  scheduled_days: r.interval,
  learning_steps: 0,
  reps: r.reps,
  lapses: r.lapses,
  state: State.Review,
  last_review: new Date(r.last),
});

/** A recall answer, or a missed quiz question. Counts in full. */
export function review(rec: Rec | undefined, id: string, knew: boolean, now: number): Rec {
  const today = dayKey(now);
  // A clock that ran fast and was then put right can leave an answer dated in the future, which the scheduler refuses.
  const at = new Date(Math.max(now, rec?.last ?? now));
  const c = scheduler.next(rec ? toFsrs(rec) : createEmptyCard(at), at, knew ? Rating.Good : Rating.Again).card;
  const newDay = knew && rec?.lastRecall !== today;
  return {
    id,
    due: c.due.getTime(),
    last: now,
    stability: c.stability,
    difficulty: c.difficulty,
    interval: c.scheduled_days,
    reps: c.reps,
    lapses: c.lapses,
    recallDays: knew ? (rec?.recallDays ?? 0) + (newDay ? 1 : 0) : 0,
    lastRecall: knew ? today : null,
    right: (rec?.right ?? 0) + (knew ? 1 : 0),
    wrong: (rec?.wrong ?? 0) + (knew ? 0 : 1),
    started: rec?.started ?? today,
  };
}

/** A right multiple-choice answer could be luck. It moves the due date a little and never counts towards learnt. */
export function quizRight(rec: Rec, now: number): Rec {
  // Once per due date, so a lucky run can't push a card away. When it comes round again it can move again.
  const { slipped: _, ...was } = rec;
  if (rec.nudged && !isDue(rec, dayKey(now))) return { ...was, right: rec.right + 1, at: now };
  const push = Math.round(rec.interval * 0.2);
  const due = isDue(rec, dayKey(now)) ? now + Math.max(1, push) * DAY : rec.due + push * DAY;
  return { ...was, due, right: rec.right + 1, nudged: true, at: now };
}

/** A card met for the first time as a quiz question, and got right. It counts as met and comes back the next day. */
export function quizFirst(id: string, now: number): Rec {
  const r = review(undefined, id, true, now);
  return { ...r, due: now + DAY, interval: 1, stability: Math.min(r.stability, 1), recallDays: 0, lastRecall: null, nudged: true };
}

/** A slip in a quick game, which could be a finger rather than a gap. It comes back tomorrow, and what was learnt stands. */
export function slip(rec: Rec, now: number): Rec {
  return { ...rec, due: Math.min(rec.due, now + DAY), wrong: rec.wrong + 1, at: now, slipped: true };
}

/** When it was last answered in any way. */
export const lastSeen = (rec: Rec) => rec.at ?? rec.last;

export const isDue = (rec: Rec, today: string) => dayKey(rec.due) <= today;

/** The chance of recalling it right now, from 0 to 1. */
export const recallNow = (rec: Rec, now: number) => scheduler.retrievability(toFsrs(rec), new Date(Math.max(now, rec.last)));

export const isLearnt = (rec: Rec | undefined, now: number): boolean => !!rec && rec.recallDays >= 2 && recallNow(rec, now) >= 0.8;
