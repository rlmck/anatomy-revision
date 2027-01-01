import data from "./roads.json";

/**
 * The paths that signals take through the 3D body, all for the right leg and the left side of the brain, which is where
 * they end up. The nerves were traced from the model (tools/atlas/roads.mjs). The model has no tracts, so in the brain
 * and cord the points were placed on slices of it, in the gaps between the parts it does have. The right is negative x.
 */
export type P3 = [x: number, y: number, z: number];
const CORD = data.cord as [y: number, z: number, half: number, deep: number][];

/** A place in the cord at a height: how far to the side (1 is the left edge), and how far back (1 is the back edge). */
export function inCord(y: number, side: number, back: number): P3 {
  const i = Math.max(0, Math.min(CORD.length - 2, Math.floor((CORD[0]![0] - y) / 0.01)));
  const [a, b] = [CORD[i]!, CORD[i + 1]!];
  const k = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0])));
  const [z, half, deep] = [1, 2, 3].map((n) => a[n]! + (b[n]! - a[n]!) * k) as P3;
  return [side * half, y, z - back * deep];
}

export interface Path {
  /** Points a millimetre or so apart. */
  pts: P3[];
  /** How far along each one is, in metres. */
  at: number[];
  length: number;
  /** Named places on the way, in metres from the start. */
  mark: Record<string, number>;
}
const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A smooth line through points. A point can be named, to say later where it is. */
export function path(through: readonly (P3 | [name: string, at: P3])[]): Path {
  const names: [number, string][] = [];
  const p = through.map((x, i) => {
    if (typeof x[0] !== "string") return x as P3;
    names.push([i, x[0]]);
    return x[1] as P3;
  });
  const pts: P3[] = [];
  const at: number[] = [];
  const mark: Record<string, number> = {};
  let length = 0;
  const add = (q: P3) => {
    if (pts.length) length += dist(pts.at(-1)!, q);
    pts.push(q);
    at.push(length);
  };
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i]!, p[i + 1]!];
    const before = p[i - 1] ?? (a.map((x, k) => 2 * x - b[k]!) as P3);
    const after = p[i + 2] ?? (b.map((x, k) => 2 * x - a[k]!) as P3);
    // Centripetal, so that it never loops back on itself where points are close together.
    const [d0, d1, d2] = [Math.sqrt(dist(before, a)) || 1e-4, Math.sqrt(dist(a, b)) || 1e-4, Math.sqrt(dist(b, after)) || 1e-4];
    const m1 = a.map((x, k) => (d1 * (x - before[k]!)) / d0 / (d0 + d1) + (d0 * (b[k]! - x)) / d1 / (d0 + d1)) as P3;
    const m2 = b.map((x, k) => (d2 * (x - a[k]!)) / d1 / (d1 + d2) + (d1 * (after[k]! - x)) / d2 / (d1 + d2)) as P3;
    const n = Math.max(1, Math.ceil(dist(a, b) / 0.0012));
    for (const [j, name] of names) if (j === i) mark[name] = pts.length ? length + (i ? dist(pts.at(-1)!, a) : 0) : 0;
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      const [t2, t3] = [t * t, t * t * t];
      add(a.map((x, c) => (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * m1[c]! * d1 + (-2 * t3 + 3 * t2) * b[c]! + (t3 - t2) * m2[c]! * d1) as P3);
    }
  }
  for (const [j, name] of names) if (j === p.length - 1) mark[name] = length;
  return { pts, at, length, mark };
}

/** The point so far along a path. */
export function along(p: Path, s: number): P3 {
  if (s <= 0) return p.pts[0]!;
  if (s >= p.length) return p.pts.at(-1)!;
  let [lo, hi] = [0, p.at.length - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (p.at[mid]! > s) hi = mid;
    else lo = mid;
  }
  const k = (s - p.at[lo]!) / (p.at[hi]! - p.at[lo]! || 1);
  const [a, b] = [p.pts[lo]!, p.pts[hi]!];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
export const other = (p: P3): P3 => [-p[0], p[1], p[2]];
/** The same path on the other side of the body. */
export const mirrored = (p: Path): Path => ({ ...p, pts: p.pts.map(other) });

/** Heights in the cord: where the fibres for the foot and the quadriceps join it, and the middle of the chest. */
export const L5 = 1.12;
export const L3 = 1.138;
export const CHEST = 1.3;

const steps = (from: number, to: number, side: number, back: number, gap = 0.03): P3[] => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / gap));
  return Array.from({ length: n + 1 }, (_, i) => inCord(from + ((to - from) * i) / n, side, back));
};
/** From the side of the cord down among the roots to the way out below L5, which is lower than where they left the cord. */
const L5_ROOT: P3[] = [[-0.0062, 1.098, -0.0285], [-0.0052, 1.07, -0.0245], [-0.0045, 1.04, -0.0235], [-0.005, 1.012, -0.0255], [-0.0095, 0.992, -0.029], [-0.02, 0.983, -0.0315]];
const L3_ROOT: P3[] = [[-0.0068, 1.122, -0.0335], [-0.0062, 1.09, -0.027], [-0.0068, 1.06, -0.024], [-0.011, 1.042, -0.021], [-0.021, 1.032, -0.019], [-0.031, 1.026, -0.018]];
/** The swelling on the sensory root, in the gap between the vertebrae. */
export const GANGLION: P3 = [-0.0205, 0.9835, -0.0325];
export const GANGLION_L3: P3 = [-0.018, 1.0345, -0.0205];
const back = (list: readonly P3[]) => [...list].reverse();
const shin = data.toShin as P3[];
const sole = data.toSole as P3[];
const thigh = data.toThigh as P3[];
const behind = (p: P3): P3 => [p[0], p[1], p[2] - 0.0012];

/** Where each part of the brain's own route sits. Checked against slices of the model at each height. */
const VPL: P3 = [0.0172, 1.6215, -0.0148];
export const motor = path([
  ["cortex", [0.0085, 1.692, -0.029]], [0.0125, 1.674, -0.023], [0.0195, 1.655, -0.0155], [0.0245, 1.64, -0.012], ["capsule", [0.0238, 1.6285, -0.0098]], [0.0208, 1.6185, -0.0035], ["midbrain", [0.0142, 1.6095, 0.0022]], [0.0098, 1.6, 0.0022], ["pons", [0.0066, 1.589, -0.0005]], [0.0044, 1.5775, -0.0055],
  ["pyramid", [0.0034, 1.567, -0.0128]], [0.0029, 1.556, -0.0192], [0.0018, 1.549, -0.0238], ["cross", [0, 1.5445, -0.0268]], [-0.0021, 1.54, -0.0292], ["cord", inCord(1.528, -0.6, 0.22)],
  ...steps(1.5, L5 + 0.016, -0.62, 0.24), ["lower", inCord(L5 + 0.004, -0.58, 0.12)], ["end", inCord(L5, -0.46, -0.2)],
]);
/** The second nerve cell, from the front horn to the muscle. */
export const toShin = path([["cell", inCord(L5, -0.42, -0.34)], inCord(L5 - 0.002, -0.55, -0.8), ["out", inCord(L5 - 0.006, -0.8, -1.05)], ...L5_ROOT, ["leaves", shin[0]!], ...shin.slice(1, -1), ["muscle", shin.at(-1)!]]);

const upTheLeg: (P3 | [string, P3])[] = [["skin", [-0.0605, 0.0085, 0.0725]], [-0.0598, 0.0135, 0.0695], ...back(sole).slice(0, -1), ["enters", sole[0]!], ["ganglion", GANGLION], ...back(L5_ROOT).slice(1).map(behind), inCord(L5 - 0.004, -0.8, 0.98), ["root", inCord(L5, -0.5, 0.8)]];
export const touch = path([
  ...upTheLeg, inCord(L5 + 0.003, -0.3, 0.62), ["column", inCord(L5 + 0.012, -0.13, 0.55)], ...steps(L5 + 0.04, 1.535, -0.13, 0.58), ["gracile", [-0.0026, 1.5555, -0.0293]], [-0.0018, 1.5585, -0.0245], ["cross", [0, 1.5605, -0.0205]], [0.0018, 1.564, -0.0178], ["medulla", [0.0021, 1.57, -0.0162]],
  ["pons", [0.0045, 1.586, -0.0122]], [0.0082, 1.6, -0.0095], ["midbrain", [0.0108, 1.609, -0.0098]], ["thalamus", VPL], [0.0236, 1.632, -0.0152], [0.022, 1.65, -0.0205], [0.0145, 1.674, -0.0325], ["cortex", [0.0088, 1.6905, -0.0435]],
]);
export const pain = path([
  ...upTheLeg, ["horn", inCord(L5 + 0.002, -0.42, 0.42)], inCord(L5 + 0.007, -0.2, 0.05), ["cross", inCord(L5 + 0.011, 0, -0.1)], inCord(L5 + 0.016, 0.3, -0.22), ["column", inCord(L5 + 0.026, 0.68, -0.42)], ...steps(L5 + 0.055, 1.53, 0.7, -0.42), [0.0072, 1.55, -0.0252], ["medulla", [0.0086, 1.565, -0.0232]],
  ["pons", [0.0125, 1.587, -0.0152]], ["midbrain", [0.0122, 1.608, -0.0138]], ["thalamus", [0.0185, 1.6205, -0.0168]], [0.0246, 1.633, -0.0168], [0.0236, 1.65, -0.0222], [0.0162, 1.6735, -0.0345], ["cortex", [0.0105, 1.6895, -0.0455]],
]);
/** The knee jerk: up from a sensor in the quadriceps, and straight back down again. Points in the thigh move with it. */
const quad: P3[] = [[-0.0705, 0.835, 0.034], [-0.083, 0.79, 0.027]];
export const stretch = path([["spindle", [-0.099, 0.655, 0.0305]], [-0.0965, 0.7, 0.0265], ...back(quad), ...back(thigh).slice(0, -1), ["enters", thigh[0]!], ["ganglion", GANGLION_L3], ...back(L3_ROOT).slice(1).map(behind), inCord(L3 - 0.004, -0.8, 0.98), ["root", inCord(L3, -0.5, 0.8)], inCord(L3, -0.44, 0.35), ["end", inCord(L3, -0.45, -0.18)]]);
export const kick = path([["cell", inCord(L3, -0.42, -0.34)], inCord(L3 - 0.002, -0.55, -0.8), ["out", inCord(L3 - 0.006, -0.8, -1.05)], ...L3_ROOT, ["leaves", thigh[0]!], ...thigh.slice(1), ...quad, [-0.0985, 0.72, 0.0235], ["muscle", [-0.103, 0.665, 0.027]]]);

/** The crest of each strip of cortex, from the middle of the head down the right side. */
export const MOTOR_CREST = data.motor as P3[];
export const SENSORY_CREST = data.sensory as P3[];
