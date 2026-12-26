import { type Pose } from "./moves";

/**
 * When everything in a movement happens. A movement is a row of poses, each with a place from 0 to 1 on the slider. It's
 * played as a round of beats: a rest, a glide to each pose in turn, a pause there, and the way back.
 */
interface Beat {
  ms: number;
  from: number;
  to: number;
  /** Where the slider goes, if not with the pose. */
  slider?: [from: number, to: number];
  /** At the same speed all through, for a movement that eases by itself or never stops. */
  steady?: boolean;
}
export interface Beats {
  /** How long one round takes, in milliseconds. */
  length: number;
  at(ms: number): { k: number; slider: number };
  /** When it's first at a place on the slider and about to move on. */
  when(k: number): number;
}
/** What the timing depends on. */
export interface Course {
  from: Pose;
  to: Pose;
  through?: readonly Pose[];
  overlap?: number;
  loop?: boolean;
}

/** Off gently, quickest half way, and gently to a stop, the way a hand or a leg moves when it's in no hurry. */
export const glide = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));
/** The furthest any one joint goes between two poses, in degrees. */
export const furthest = (a: Pose, b: Pose) => Math.max(0, ...[...Object.keys(a), ...Object.keys(b)].map((k) => Math.abs((a[k as keyof Pose] ?? 0) - (b[k as keyof Pose] ?? 0))));
/** A joint that has further to go takes longer, so that everything moves at a pace the eye can follow. */
export const timeFor = (a: Pose, b: Pose) => Math.min(1800, Math.max(950, 700 + 9 * furthest(a, b)));

const START = 450;
const PAUSE = 650;
/** At a pose that's only passed on the way back to the start. */
const PASS = 180;
/** How much slower it goes back than it came. */
const BACK = 1.15;

export function beatsOf(m: Course): Beats {
  const stops = [m.from, ...(m.through ?? []), m.to];
  const n = stops.length - 1;
  const all: Beat[] = [];
  let there: number;
  if (m.loop) {
    all.push({ ms: 4800, from: 0, to: 1, steady: true });
    there = 1;
  } else {
    const legs = stops.slice(1).map((p, i) => timeFor(stops[i]!, p));
    const rest = (k: number, ms: number) => all.push({ ms, from: k, to: k });
    rest(0, START);
    if (m.overlap !== undefined) {
      const ms = Math.max(...legs) * (1 + (n - 1) * (1 - m.overlap));
      all.push({ ms, from: 0, to: 1, steady: true });
      there = all.length;
      rest(1, PAUSE);
      all.push({ ms: ms * BACK, from: 1, to: 0, steady: true });
    } else {
      const pause = (i: number) => rest(i / n, stops[i] === m.from ? PASS : PAUSE);
      legs.forEach((ms, i) => {
        if (i) pause(i);
        all.push({ ms, from: i / n, to: (i + 1) / n });
      });
      there = all.length;
      rest(1, PAUSE);
      // A round that comes back to the start between poses goes there from the last one too, and doesn't run backwards.
      if (n > 1 && stops[n - 1] === m.from) {
        all.push({ ms: legs[n - 1]!, from: 1, to: (n - 1) / n });
        all[0] = { ...all[0]!, slider: [(n - 1) / n, 0] };
      } else
        for (let i = n; i > 0; i--) {
          if (i < n) pause(i);
          all.push({ ms: legs[i - 1]! * BACK, from: i / n, to: (i - 1) / n });
        }
    }
  }
  const length = all.reduce((sum, b) => sum + b.ms, 0);
  const way = (b: Beat, x: number) => (b.steady ? x : glide(x));
  return {
    length,
    at(ms) {
      let t = ((ms % length) + length) % length;
      const b = all.find((x) => (t < x.ms ? true : ((t -= x.ms), false))) ?? all.at(-1)!;
      const x = way(b, t / b.ms);
      const k = b.from + (b.to - b.from) * x;
      return { k, slider: b.slider ? b.slider[0] + (b.slider[1] - b.slider[0]) * x : k };
    },
    when(k) {
      let t = 0;
      for (const b of all.slice(0, there)) {
        if (b.to > b.from && k >= b.from && k < b.to) {
          let [lo, hi] = [0, 1];
          for (let i = 0; i < 24; i++) {
            const x = (lo + hi) / 2;
            if (b.from + (b.to - b.from) * way(b, x) < k) lo = x;
            else hi = x;
          }
          return t + hi * b.ms;
        }
        t += b.ms;
      }
      return t;
    },
  };
}
