import editions from "../content/pulse.json";
import { dayKey, daysBetween } from "./dates";

/**
 * Pulse: one minute, once a day, with the same questions in the same order for everyone. There's no server, so each
 * device works the day's questions out from the date alone. For two scores to be worth comparing, nothing else may change
 * them: not what the learner has done, not a new card, not a rewording. That's why the questions come from a list of their
 * own, content/pulse.json. A list that has started is never changed. A better one is added below it with a later date,
 * far enough ahead for every device to have updated by then.
 */

export type Ask = "bone" | "spot" | "joint" | "muscle" | "nerve" | "knee" | "part";
export const ASKS: Record<Ask, string> = {
  bone: "Which bone is lit up?",
  spot: "Which part of the bone is lit up?",
  joint: "Which joint is lit up?",
  muscle: "Which muscle is lit up?",
  nerve: "Which nerve is lit up?",
  knee: "Which part of the knee is lit up?",
  part: "What's lit up?",
};
export interface Edition {
  from: string;
  /** What to ask, the card, and names that are wrong for its picture. */
  items: string[][];
}
export interface Beat {
  ask: Ask;
  id: string;
  options: string[];
}

export const MINUTE = 60_000;
/** The picture appears this long after Start. */
export const READY = 3000;
/** How long each answer stays up. A wrong one stays long enough to read the right name, and that's all it costs. */
export const HOLD = { right: 350, wrong: 2000 };
/** Nobody gets through more than this in a minute. */
export const MOST = 60;
/** This many are new each day, until the whole list has been round. */
const FRESH = 25;

/* Whole numbers only, so that every browser gets the same ones. */
const seedOf = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** Mulberry32: a whole number below `n` each time. */
function dice(seed: string) {
  let a = seedOf(seed);
  return (n: number) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
function shuffled<T>(list: readonly T[], roll: (n: number) => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function deal(day: string, all: readonly Edition[] = editions as Edition[]): Beat[] {
  const { from, items } = [...all].reverse().find((e) => e.from <= day) ?? all[0]!;
  const parts = Math.floor(items.length / FRESH);
  const n = Math.max(0, daysBetween(from, day));
  const round = shuffled(items, dice(`${from}/${Math.floor(n / parts)}`));
  const first = round.splice((n % parts) * FRESH, FRESH);
  const roll = dice(day);
  return [...first, ...shuffled(round, roll)].slice(0, MOST).map(([ask, id, ...wrong]) => ({ ask: ask as Ask, id: id!, options: shuffled([id!, ...shuffled(wrong, roll).slice(0, 3)], roll) }));
}

/** Three letters that differ if the questions do. */
export const sumOf = (beats: readonly Beat[]) => (seedOf(beats.map((b) => [b.id, ...b.options].join()).join(";")) % 46656).toString(36).padStart(3, "0");

/* ---------- a go ---------- */

/** One answer: tenths of a second into the minute, and whether it was right. */
export interface Hit {
  t: number;
  right: boolean;
}
export interface Go {
  /** When the minute began, or will. */
  at: number;
  sum: string;
  /** `ms` is exactly when, so that every wait is the same length. A go from before it was kept has only `t`. */
  hits: (Hit & { pick: string; ms?: number })[];
  /** The result has been counted towards the cards. */
  over?: true;
}
export interface PulseSaved {
  /** Three letters made up on this device, so that it knows its own score when it sees it. */
  tag: string;
  days: Record<string, Go>;
  /** The last score somebody sent for each day, as it arrived. */
  theirs: Record<string, string>;
}
export const newPulse = (): PulseSaved => ({ tag: Math.floor(Math.random() * 46656).toString(36).padStart(3, "0"), days: {}, theirs: {} });

export const scoreOf = (hits: readonly Hit[]) => hits.filter((h) => h.right).length;
/** When the question after the last answer appears. */
export const nextAt = (go: Go) => {
  const last = go.hits.at(-1);
  return go.at + (last ? (last.ms ?? last.t * 100) + HOLD[last.right ? "right" : "wrong"] : 0);
};
/**
 * Which question is up, and the answer it has had, if any. When the minute ends, everything stays as it was at that
 * moment: a question nobody answered isn't marked, and nor does the one before it come back.
 */
export function showing(go: Go, now: number) {
  const answered = go.hits.length > 0 && (go.hits.length >= MOST || Math.min(now, go.at + MINUTE) < nextAt(go));
  return { at: go.hits.length - (answered ? 1 : 0), answer: answered ? go.hits.at(-1) : undefined };
}
export const isOver = (go: Go, now: number) => now >= go.at + MINUTE || go.hits.length >= MOST;

/* ---------- sending a score ---------- */

export interface Theirs {
  sum: string;
  tag: string;
  hits: Hit[];
}
/** Only when each answer came and whether it was right. Nothing about what was asked, so it can't give an answer away. */
export function encode(go: Go, tag: string): string {
  let last = 0;
  return (
    go.sum +
    tag +
    go.hits
      .map(({ t, right }) => {
        const pair = ((t - last) * 2 + (right ? 1 : 0)).toString(36).padStart(2, "0");
        last = t;
        return pair;
      })
      .join("")
  );
}
/** Null for anything that isn't a score, such as a link that was cut short in the middle. */
export function decode(code: string): Theirs | null {
  if (!/^[0-9a-z]{6}([0-9a-z]{2})*$/.test(code) || code.length > 6 + MOST * 2) return null;
  let t = 0;
  const hits = (code.slice(6).match(/../g) ?? []).map((pair): Hit => {
    const n = parseInt(pair, 36);
    t += n >> 1;
    return { t, right: n % 2 === 1 };
  });
  return t <= MINUTE / 100 ? { sum: code.slice(0, 3), tag: code.slice(3, 6), hits } : null;
}

export const isDay = (s: string) => /^20\d\d-[01]\d-[0-3]\d$/.test(s) && dayKey(new Date(`${s}T12:00`).getTime()) === s;
export const dateOf = (day: string, weekday = false) => new Date(`${day}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(weekday && { weekday: "long" }) });
export const beats = (n: number) => `${n} ${n === 1 ? "beat" : "beats"}`;

export function message(day: string, go: Go, link: string): string {
  const hearts = go.hits.map((h) => (h.right ? "❤️" : "💔"));
  const rows = Array.from({ length: Math.ceil(hearts.length / 8) }, (_, i) => hearts.slice(i * 8, i * 8 + 8).join(""));
  return [`Pulse, ${dateOf(day)}: ${beats(scoreOf(go.hits))} in a minute`, ...rows, `Same questions, one go. Beat it: ${link}`].join("\n");
}

/** Days both have played, with the same questions. */
export function tally({ days, theirs }: PulseSaved) {
  const both = Object.keys(days)
    .filter((d) => days[d]!.over && theirs[d])
    .flatMap((d) => {
      const them = decode(theirs[d]!);
      return them && them.sum === days[d]!.sum ? [[scoreOf(days[d]!.hits), scoreOf(them.hits)] as const] : [];
    });
  return { you: both.filter(([a, b]) => a > b).length, them: both.filter(([a, b]) => a < b).length, days: both.length };
}

/* ---------- the trace ---------- */

/** How wide and how tall a trace is drawn. Ten units are a second. */
export const TRACE = { w: 600, h: 60, base: 42 };
/** A line that beats at every right answer, taller for a quicker one, and drops at a wrong one. */
export function trace(hits: readonly Hit[], until = TRACE.w): string {
  const { base } = TRACE;
  let last = 0;
  const parts = hits.map(({ t, right }) => {
    const quick = Math.max(0, 1 - (t - last) / 60);
    last = t;
    const x = Math.max(4, Math.min(TRACE.w - 5, t));
    if (!right) return `L${x - 3} ${base}L${x} ${base + 11}L${x + 3} ${base}`;
    const up = Math.round(18 + quick * 20);
    return `L${x - 4} ${base}L${x - 2.5} ${base + 3}L${x} ${base - up}L${x + 2} ${base + 7}L${x + 3.5} ${base}`;
  });
  return `M0 ${base}${parts.join("")}L${Math.max(until, last + 5 > TRACE.w ? TRACE.w : last + 5)} ${base}`;
}
