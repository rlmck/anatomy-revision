import json from "../content/pain.json";
import type { Spot } from "./atlas/spot";
import type { Fact } from "./conditions";

export type Region = "finger" | "thumb" | "palm" | "back" | "wrist";
export interface Option {
  id: string;
  /** How it's said back when it fits a cause. */
  s: string;
  t: string;
  for?: Region[];
}
export interface Question {
  id: "red" | "start" | "when" | "angle" | "grip" | "signs";
  ask: string;
  many?: boolean;
  none: string;
  for?: Region[];
  options: Option[];
}
export interface Test extends Fact {
  n: string;
  move?: string;
}
export interface Exercise extends Fact {
  n: string;
  dose: string;
  move?: string;
}
export type Level = "now" | "days" | "gp" | "self";
/** When to see someone about it, always as an "if", so that a small niggle isn't told to go. */
export interface Seen extends Fact {
  /** How serious it is by nature. It decides the order, and is never shown. */
  level: Level;
  /** The same, if it began with a fall or a sudden pull. */
  hurt?: Level;
  /** The heading over it, if it isn't "When to see a physio". */
  h?: string;
}
/** Said outright, but only when an answer points to it, in the same way as `needs`. */
export interface Go extends Fact {
  when: string[];
  level: "now" | "days";
}
export interface Cause {
  id: string;
  name: string;
  sub: string;
  /** Where it hurts, as a part and a face of it, and how typical that is. "*" is anywhere, for things that aren't about one place. */
  at: Record<string, number>;
  fits: Partial<Record<Question["id"], string[]>>;
  /** Answers that count for more. */
  strong: string[];
  /** It's unlikely without one of these. "a+b" is both together, and "!a" is without it. */
  needs?: string[];
  /** It isn't offered with any of these. */
  not?: string[];
  /** Fingers it mostly happens to. */
  digits?: number[];
  /** Parts of the 3D hand to light up. # stands for the finger. */
  show: string[];
  tendon?: boolean;
  what: Fact;
  gives: Fact[];
  tests: Test[];
  now: Fact[];
  rehab: (Fact & { h: string; ex: string[] })[];
  time: Fact;
  climb?: Fact;
  seen: Seen;
  go?: Go[];
}
const data = json as unknown as {
  sources: Record<string, { n: string; u: string }>;
  honest: Fact;
  /** What's said after the list when nothing can't wait. */
  later: { ease: Fact; easy: Fact; if: Fact[]; how: Fact; knock: Fact; soon: Fact };
  none: Fact;
  urgent: Record<string, Fact & { level: "now" }>;
  under: Record<string, { n: string[]; show: string[]; src: string[] }>;
  questions: Question[];
  exercises: Record<string, Exercise>;
  causes: Cause[];
};
export const { causes, exercises, questions, urgent, honest, later, none } = data;
export const painSources = data.sources;
export const causeById = new Map(causes.map((c) => [c.id, c]));

export type Answers = Partial<Record<Question["id"], string[]>>;

export const regionOf = ({ part }: Spot): Region =>
  part.startsWith("t-") ? "thumb" : part.startsWith("palm") ? "palm" : part === "hand" ? "back" : part.startsWith("wrist") || part === "forearm" ? "wrist" : "finger";
/** How typical it is for a cause to hurt here. A spot on the right part but another side of it counts for less. */
const placeOf = ({ at }: Cause, { part, face }: Spot) => at[`${part}/${face}`] ?? at[`${part}/*`] ?? Math.max(at["*"] ?? 0, 0.4 * Math.max(0, ...Object.entries(at).filter(([k]) => k.split("/")[0] === part).map(([, w]) => w)));
/** Asked wherever they fit, because of what they mean together (`flagsOf`), even if no cause here needs them. */
const ALWAYS = ["young", "pop", "whole", "stretch", "notip", "numb-m", "numb-u"];
/** Only the questions, and the answers to them, that can tell apart the causes of pain in this place. */
export const questionsFor = (s: Spot): Question[] => {
  const r = regionOf(s);
  const near = causes.filter((c) => placeOf(c, s) > 0);
  const useful = new Set([...ALWAYS, ...near.flatMap((c) => [...(c.at["*"] ? [] : Object.values(c.fits).flat()), ...c.strong, ...[...(c.needs ?? []), ...(c.at["*"] ? [] : (c.go ?? []).flatMap((g) => g.when))].flatMap((x) => x.replaceAll("!", "").split("+")), ...(c.not ?? [])])]);
  return questions
    .filter((q) => !q.for || q.for.includes(r))
    .map((q) => ({ ...q, options: q.options.filter((o) => (!o.for || o.for.includes(r)) && (q.id === "red" || q.id === "start" || q.id === "angle" || useful.has(o.id))) }))
    .filter((q) => q.options.length && (q.id !== "angle" || (s.digit !== 1 && q.options.some((o) => useful.has(o.id)))));
};

export const DIGITS = ["", "thumb", "index finger", "middle finger", "ring finger", "little finger"];
const PARTS: Record<string, string> = {
  tip: "Tip of the #", dip: "End joint of the #", mid: "Middle of the #", pip: "Middle joint of the #", prox: "Base of the #", mcp: "Knuckle of the #",
  "t-tip": "Tip of the thumb", "t-ip": "End joint of the thumb", "t-prox": "Middle of the thumb", "t-mcp": "Knuckle of the thumb", "t-base": "Base of the thumb",
  "palm-thumb": "Palm, below the thumb", "palm-mid": "Palm, below the #", "palm-little": "Heel of the hand, little finger side", hand: "Back of the hand, above the #",
  "wrist-thumb": "Wrist, thumb side", "wrist-mid": "Middle of the wrist", "wrist-little": "Wrist, little finger side", forearm: "Just above the wrist",
};
export const nameOf = ({ digit, part }: Spot) => PARTS[part]!.replace("#", DIGITS[digit] || "fingers");
export const faceOf = ({ part, face }: Spot) => (part.startsWith("palm") || part === "hand" ? "" : face === "palm" ? "palm side" : face === "back" ? "back" : part.startsWith("wrist") ? "edge" : "side");
/** Everywhere that can be tapped, as lists to choose from. */
const FACES = ["palm", "back", "side"] as const;
const one = (digit: number, parts: string[], faces: readonly Spot["face"][]): Spot[] => parts.flatMap((part) => faces.map((face) => ({ digit, part, face })));
export const PLACES: { name: string; spots: Spot[] }[] = [
  { name: "Thumb", spots: [...one(1, ["t-tip", "t-ip", "t-prox", "t-mcp"], FACES), ...one(1, ["t-base"], ["back", "side"])] },
  ...[2, 3, 4, 5].map((d) => ({ name: DIGITS[d]!.replace(/^./, (x) => x.toUpperCase()), spots: one(d, ["tip", "dip", "mid", "pip", "prox", "mcp"], FACES) })),
  { name: "Palm", spots: [{ digit: 1, part: "palm-thumb", face: "palm" }, ...[2, 3, 4].flatMap((d) => one(d, ["palm-mid"], ["palm"])), { digit: 5, part: "palm-little", face: "palm" }] },
  { name: "Back of the hand", spots: [2, 3, 4, 5].flatMap((d) => one(d, ["hand"], ["back"])) },
  { name: "Wrist", spots: [...one(0, ["wrist-thumb"], FACES), ...one(0, ["wrist-mid"], ["palm", "back"]), ...one(0, ["wrist-little"], FACES), ...one(0, ["forearm"], ["palm", "back"])] },
];
const withDigit = (ids: readonly string[], digit: number) => ids.map((id) => id.replace("#", String(digit || 4)));
/** Where to look for a cause: the spot that was tapped if it can hurt there, or else the place it hurts most. */
export function focusOf(c: Cause, s: Spot | null): Spot {
  const [part, face] = Object.entries(c.at).filter(([k]) => k !== "*").sort(([a, x], [b, y]) => Number(b.startsWith(`${s?.part}/`)) - Number(a.startsWith(`${s?.part}/`)) || y - x)[0]![0].split("/") as [string, string];
  const digit = part.startsWith("t-") || part === "palm-thumb" ? 1 : /wrist|forearm/.test(part) ? 0 : part === "palm-little" ? 5 : s?.digit && s.digit > 1 ? s.digit : (c.digits?.at(-1) ?? 4);
  return { digit, part, face: face === "back" || (face === "*" && part === "hand") ? "back" : "palm" };
}
export const underOf = (s: Spot) => {
  const u = data.under[`${s.part}/${s.face}`] ?? data.under[`${s.part}/*`];
  return u && { names: u.n, show: withDigit(u.show, s.digit), src: u.src };
};

/**
 * What can't wait: the answers to the first question, and any others that are worrying side by side. Each is a key of
 * `urgent`. They're kept apart from the causes, because they matter whatever the cause turns out to be.
 */
export function flagsOf(answers: Answers): string[] {
  const all = saidIn(answers);
  const any = (...ids: string[]) => ids.some((id) => all.has(id));
  const hurt = any("fall", "pull");
  return [
    ...(answers.red ?? []),
    // A knock, a sore joint or arthritis can swell a whole finger too, so it takes a sign that points to infection.
    ...(any("whole") && (any("hot", "cut") || (hurt ? any("stretch") && any("rest") : any("stretch", "rest"))) ? ["sheath"] : []),
    ...(any("fall") && any("numb-m", "numb-u") && any("swell", "bruise", "whole", "rest") ? ["nerve"] : []),
    ...(hurt && any("notip") ? ["tendon"] : []),
    ...(any("neck") && (any("weak") || (any("fall") && any("numb-m", "numb-u"))) ? ["neck"] : []),
  ];
}

const saidIn = (answers: Answers) => new Set(Object.values(answers).flat());
/** "a+b" is both together, and "!a" is without it. */
const together = (x: string, all: Set<string>) => x.split("+").every((y) => (y[0] === "!" ? !all.has(y.slice(1)) : all.has(y)));
/** What to do about this cause, if something they said points to getting it seen. Most of the time nothing does. */
export function goFor({ go }: Cause, answers: Answers): Go | undefined {
  const all = saidIn(answers);
  return go?.find((g) => g.when.some((x) => together(x, all)));
}

/** Some, such as an infection, could be in whatever is under the spot, so that lights up instead. */
export const showFor = (c: Cause, s: Spot | null) => (c.show.length || !s ? withDigit(c.show, s?.digit ?? 4) : (underOf(s)?.show ?? []));

/** How well it has to fit before a cause is worth mentioning, and how many to show first. */
const LEAST = 4;
const FIRST = 4;
export interface Match {
  cause: Cause;
  score: number;
  /** What was said that fits it. */
  why: string[];
}
export const levelOf = ({ seen }: Cause, { start }: Answers): Level => (seen.hurt && (start?.includes("fall") || start?.includes("pull")) ? seen.hurt : seen.level);
/**
 * Puts causes in order. Where it hurts counts most, then the things that point to one cause and not another. It's a
 * rough sum made to agree with how the sources describe each one, not a measured chance, so no number is ever shown.
 * `likely` is empty when nothing fits, which is better said than guessed at.
 */
export function rank(spot: Spot, answers: Answers): { likely: Match[]; also: Match[] } {
  const all = saidIn(answers);
  const shorts = new Map(questions.flatMap((q) => q.options.map((o) => [o.id, o.s] as const)));
  const list = causes.flatMap((cause): Match[] => {
    const { fits, strong, needs, not, digits, seen } = cause;
    let place = placeOf(cause, spot);
    if (!place || not?.some((x) => all.has(x))) return [];
    if (digits && spot.digit && !digits.includes(spot.digit)) place *= 0.5;
    const why: string[] = [];
    let score = place * 2;
    const start = answers.start?.[0];
    if (start) {
      if (fits.start?.includes(start)) [score] = [score + 2, why.push(start)];
      else score -= 2;
    }
    let hits = 0;
    for (const w of answers.when ?? []) {
      if (fits.when?.includes(w)) {
        why.push(w);
        if (++hits <= 3) score += 1.2;
      } else score -= 0.3;
    }
    const angle = answers.angle?.[0];
    if (angle && fits.angle) {
      if (fits.angle.includes(angle)) [score] = [score + 1, why.push(angle)];
      else if (!fits.angle.includes("any")) score -= 0.4;
    }
    const grip = answers.grip?.[0];
    if (grip && fits.grip) {
      if (fits.grip.includes(grip)) [score] = [score + 1.5, why.push(grip)];
      else score -= 0.5;
    }
    for (const x of [...(answers.red ?? []), ...(answers.signs ?? [])])
      if (fits.signs?.includes(x)) {
        why.push(x);
        score += 1.5;
      }
    // Something that can't wait counts for most of all.
    for (const x of strong) if (all.has(x)) score += answers.red?.includes(x) ? 6 : 2;
    if (needs && !needs.some((x) => together(x, all))) {
      // Nobody with a small niggle needs to read about an infection or a lost blood supply that nothing points to.
      if (seen.level === "now") return [];
      score *= 0.3;
    }
    return [{ cause, score, why: [...new Set(why)].map((x) => shorts.get(x)).filter((x) => x !== undefined) }];
  });
  list.sort((a, b) => b.score - a.score);
  const top = list[0]?.score ?? 0;
  const likely = list.filter((m) => m.score >= Math.max(LEAST, top * 0.45)).slice(0, FIRST);
  // Something serious that nothing said points to comes after the ordinary causes, and what settles by itself comes
  // last, so it never sits above anything that needs seeing.
  const back = ({ cause: c }: Match) => (c.seen.level === "self" ? 2 : c.seen.level === "now" && !goFor(c, answers) ? 1 : 0);
  if (likely.some((m) => /now|days/.test(levelOf(m.cause, answers)))) likely.sort((a, b) => back(a) - back(b));
  return { likely, also: list.filter((m) => !likely.includes(m) && m.score > 1.5).slice(0, 5) };
}
