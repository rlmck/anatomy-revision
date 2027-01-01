// What's shown while an answer is explained on a ride. Each has a shot of its own: the camera leaves the ride for it, and comes back as the next line begins.
import { calm, clamp, clear, ease, now, put, shot, tall, w, world } from "./stage.js";
import { between } from "./sets.js";
import { atHeight, aura, burst, cable, onWire, road6, spread, wireOn, wires6 } from "./extras.js";
import { face, SLICE } from "./rides.js";
import { hex } from "./gfx.js";
import { HAND } from "./world.js";
import { C } from "./stage.js";

/* ---------- in step with the words ---------- */
const clean = (t) => t.replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1").replaceAll("’", "'");
// How long each letter and pause takes, near enough, to find when a word is said.
const weigh = (t) => { let n = 0; for (const c of t) n += c === "." || c === "?" || c === ":" ? 9 : c === "," ? 5 : 1; return n; };
/** Seconds since the eye reached some words of the explanation. Below 0 if that's still to come. */
export const heard = (st, words) => {
  if (!st.answered || !st.T || st.then !== null) return -9; if (st.why0 === undefined) st.why0 = st.age;
  const t = clean(st.b.ask.why), i = t.indexOf(clean(words)), all = st.T - 0.6 - st.why0; if (i < 0) throw new Error("No such words: " + words);
  return st.age - st.why0 - (weigh(t.slice(0, i)) / Math.max(1, weigh(t) - 9)) * all;
};
/** 0 to 1, smoothly, from when some words are said. */
export const since = (st, words, secs = 0.8, early = 0.15) => ease((heard(st, words) + early) / secs);

/** The wires are as thick as they need to be for the whole body, so they aren't drawn until the camera is far enough away: 0 near, 1 far. */
let far = 1;
/* ---------- leaving the ride, and coming back ---------- */
/** ride(t, live, st) is the ride. A question with `act` has a shot of its own once it's answered: act(st, dt, view) shows things and returns the camera's view. `early`: how many seconds before the explanation ends it starts back, when the next line begins with something that mustn't be missed. `back(k)` is called as it comes back, with k from 1 to 0. */
export const staged = (ride, scenes) => {
  const all = scenes.flatMap((s) => s.beats); let k = 0, on = null, last = null, seen = null, gone = 0;
  return (t, dt, live, st) => {
    if (st !== last) { const i = all.indexOf(st.b); if (!on || (all[i - 1] !== on && st.b !== on)) { k = 0; on = null; } last = st; }
    st.away = k; const view = ride(t, live, st), b = st.b, go = b.act && st.answered && st.since > 0.5 && (!b.when || b.when(st)) && !(st.home = !!b.early && st.then === null && st.T - st.age < b.early); if (go) on = b;
    const step = dt / (go ? b.out ?? 2.3 : on?.home ?? 2); k = calm ? +go : clamp(k + (go ? step : -step));
    far = ease(((seen && k > 0 ? between(view, seen, ease(k)).d : view.d) - 0.45) / 0.3); gone = go ? gone + dt : 0;
    // `dip`: through the dark instead of flying, where the way out would go through too much.
    if (go && b.dip && !calm) { if (gone < 0.28) { k = 0; now.dark = ease(gone / 0.28); return view; } k = 1; far = 1; }
    if (go) { const keep = now.dust; clear(); w.dots.begin(); w.over.begin(); world.uShine.value = 0; now.dust = keep * 0.6; seen = b.act(st, dt, view); if (b.dip && !calm && gone < 0.75) { now.u = 1; now.dark = 1 - ease((gone - 0.5) / 0.25); if (gone < 0.5) for (const p of Object.values(w.parts)) for (const n of ["s", "g", "glow"]) p.now[n] = p.want[n]; } } else if (k > 0 && on) on.back?.(ease(k)); else if (k <= 0) on = null;
    return k > 0 && seen ? between(view, seen, ease(k)) : view;
  };
};

/* ---------- the whole body ---------- */
export const drift = (at, by, secs) => at + by * Math.sin((now.clock * 6.283) / secs);
/** Everything as outlines, seen from behind, so that left and right are where they are on the small figure. */
export const body = ({ x = 0, y = 0.885, az = 184, fit = 1.94, head = 0.3, el = 3 } = {}) => { put("bones", { g: 0.3 }); put("cortex", { g: head }); put("cerebellum stem cord", { g: 0.3 }); return shot([x, y, -0.02], 2.35, drift(az, 5, 30), el, { fog: 0.05, fit }); };
/** How strongly each leg is lit. One that gets no orders goes dark. */
export const legs = (right, left) => { put("femur patella shin foot", { g: 0.15 + 0.8 * right }); put("leftLeg", { g: 0.15 + 0.8 * left }); };
const LEG = spread([[-0.07, 0.93, -0.02], [-0.088, 0.8, -0.01], [-0.086, 0.6, -0.01], [-0.085, 0.45, -0.025], [-0.095, 0.3, -0.035], [-0.088, 0.1, -0.035], [-0.083, 0.045, 0.02]], 16), ARM = spread([[-0.16, 1.42, -0.03], [-0.21, 1.24, -0.035], [-0.235, 1.1, -0.03], [-0.262, 0.95, 0], [-0.285, 0.8, 0.03]], 11);
export const LIMB = { R: LEG, L: LEG.map(([x, y, z]) => [-x, y, z]), arm: ARM };
/** A limb with a soft light in it while it's working. */
export const lit = (limb, col, k) => aura(LIMB[limb], 0.075, hex(col), 0.5 * k * far);

/* ---------- wires ---------- */
/** One of the six wires, cut so far along. age: seconds since. back: 1 as it's put right. */
export const snip = (name, s, age, back = 0, o = {}) => { wires6(); const g = age > 0 && back < 1; wireOn(name, (o.show ?? 1) * far, { gone: g ? s : 99, wide: g ? Math.max(0.0005, (0.004 + 0.009 * ease(age / 0.35)) * (1 - back)) : 0.001, hot: g ? (0.35 + 1.3 * Math.exp(-age * 0.5)) * (1 - back) : 0, head: g ? age * 0.75 * (1 - back) : 0 }); };
export const whole = (name, k = 1, o = {}) => { wires6(); wireOn(name, k * far, o); };
/** A wire of our own, made with `piece`. */
export const wired = (name, k = 1, o = {}) => wireOn(name, k * far, o);
/** Draws part of one of the three ways as a wire of its own. from and to: how far along. */
export const piece = (name, way, from, to, col, o = {}) => { const q = road6()[way], pts = [], at = []; q.pts.forEach((p, i) => { if (q.at[i] >= from && q.at[i] <= to) { pts.push(o.bend ? o.bend(p, q.at[i]) : p); at.push(q.at[i]); } }); cable(name, { pts, at }, 0.0058, col, { speed: 0.5, gap: 0.5, long: 0.09, fat: 0.0014, ...o }); return [pts[0], pts.at(-1)]; };
/** The cut cord from straight above. */
export const above = (d, x = -0.0004, el = 76) => { face(1); const v = shot([x, SLICE - 0.0008, -0.0348], d, 180, el + 1.2 * Math.sin(now.clock * 0.4), { tall: 1.4, fov: 44, fog: 0.24 / d, near: d * 0.02 }); v.close = v.d * 0.12; return v; };
export { atHeight, burst, onWire, C, HAND, face, SLICE, put, now, ease, clamp, shot, tall, w, between };
