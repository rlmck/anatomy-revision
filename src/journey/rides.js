// The journeys: down with an order to move, up with a touch and a pain, and the knee jerk. Each says what to show at a moment.
import * as T from "three";
import { add, apart, ease, END, HAND, M, mix, road, S, SECOND, sub, unit } from "./world.js";
import { along, kick, L3, L5, motor, pain, stretch, toShin, touch, inCord, GANGLION, GANGLION_L3 } from "./roads";
import { seated } from "./gfx.js";
import { C, calm, cam, clamp, hex, now, put, shot, tall, thread, V, w, world } from "./stage.js";
import * as sound from "./sound.js";
import { endings, ganglion, plate } from "./ridekit.js";
import { spread as evenly } from "./extras.js";
import { aura, between, cable, haze, heard, lerp, mix3, posed, ramp, reached, SENSOR, sensor, strike, swing, wireOn } from "./extras.js";

/** A smooth curve through values at times, that never overshoots. */
export const curve = (...k) => {
  const t = k.map((x) => x[0]), v = k.map((x) => x[1]), n = k.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (t[i + 1] - t[i]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) { const [a, b] = [t[i] - t[i - 1], t[i + 1] - t[i]]; m.push(d[i - 1] * d[i] <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i])); }
  m.push(d[n - 2]);
  return (x) => {
    if (x <= t[0]) return v[0]; if (x >= t[n - 1]) return v[n - 1];
    let i = 0; while (x > t[i + 1]) i++;
    const h = t[i + 1] - t[i], k2 = (x - t[i]) / h, a = k2 * k2, b = a * k2;
    return (2 * b - 3 * a + 1) * v[i] + (b - 2 * a + k2) * h * m[i] + (3 * a - 2 * b) * v[i + 1] + (b - a) * h * m[i + 1];
  };
};
const DYE = { down: hex(C.down), out: hex(C.out), touch: hex(C.touch), pain: hex(C.pain), gold: hex("#ffd27a"), white: hex("#fff0dd") };
export { DYE };

/** A road with its wobbles taken out, for the camera to follow. wide(s) is over how many millimetres. */
const settleRoad = (at, from, to, wide) => {
  const STEP = 0.001, N = Math.round((to - from) / STEP), raw = Array.from({ length: N + 1 }, (_, i) => at(from + i * STEP)), out = [];
  for (let i = 0; i <= N; i++) {
    const c = Math.round(wide(from + i * STEP)); let q = [0, 0, 0], all = 0;
    for (let k = -c; k <= c; k++) { const j = clamp(i + k, 0, N), g = Math.exp((-2.2 * k * k) / (c * c)); all += g; q = add(q, raw[j], g); }
    out.push(q.map((v) => v / all));
  }
  return (s) => { const x = clamp((s - from) / STEP, 0, N - 1.001), i = Math.floor(x); return mix(out[i], out[i + 1], x - i); };
};
const spark = (p, size, dye, tail) => {
  w.over.add(...p, size * (0.9 + 0.12 * Math.sin(now.clock * 17)), dye, 0.8); w.dots.add(...p, size * 2.6, dye, 0.42);
  for (let k = 1; k <= 14; k++) { const q = tail(k * size * 0.5); if (!q) break; const z = k * 2.4 + now.clock * 5; w.dots.add(q[0] + Math.cos(z) * size * 0.16, q[1], q[2] + Math.sin(z) * size * 0.16, size * 0.55 * (1 - k / 17), dye, 0.55 * (1 - k / 15)); }
};
const lamp = (p, dye, reach, shine) => { world.uSpark.value.set(...p); world.uSparkCol.value.copy(dye); world.uReach.value = reach; world.uShine.value = shine; };
export const lights = { spark, lamp };
/** The neighbours of a cell, going off by themselves. */
const crowd = (k, clear = 0) => { if (k < 0.02) return; thread("crowd", k); for (const b of w.bodies) { const f = (now.clock * (0.22 + b.seed * 0.3) + b.seed * 9) % 1, up = Math.exp(-f * 6) * ease(f / 0.1) * 1.3; let far = 1; if (clear) { const d = Math.hypot(cam.position.x - b.p[0], cam.position.y - b.p[1], cam.position.z - b.p[2]); far = ease((d - clear) / clear); if (far < 0.01) continue; } w.dots.add(...b.p, b.r * (1.25 + 1.3 * up), b.col, (0.3 + 0.9 * up) * k * far); } };
export { crowd };
/** Warms a cell as the pushes add up, 0 to 1, and lets it cool after it goes off. */
export const warm = (x, ch, spent, on = 1) => { x.want = on; const u = x.push.material.uniforms; u.uShow.value = on * (0.35 + 1.1 * ch); u.uFire.value = 0.3 + 0.7 * ch; u.uSpeed.value = 0.004; const gl = x.mat.uniforms.uGlow; gl.value += (0.22 + ch * 0.6 + spent - gl.value) * (1 - Math.exp(-now.dt * 14)); /* lights up fast, but never all at once */ x.mat.uniforms.uNear.value = 0.0012; };
const drift = (from, to, age, wide, many, r0, col, long = 1.7) => { for (let k = 0; k < many; k++) { const h = (k * 0.618034) % 1, a = k * 2.399963, q = (age - h * 1.1) / (long * (0.6 + 0.5 * h)); if (q < 0 || q > 1.15) continue; const y = Math.sqrt((k + 0.5) / many) * wide * (0.5 + 0.8 * q), m = mix(from, to, Math.min(1, q * 1.02)); w.dots.add(m[0] + Math.cos(a) * y, m[1] + Math.sin(a) * y * 0.8 + Math.sin(now.clock * 3 + k) * wide * 0.05, m[2] + Math.sin(a * 1.7) * y * 0.6, r0 * (0.7 + 0.6 * h), col, 0.9 * Math.min(1, q * 8) * (1 - ease((q - 0.85) / 0.3))); } };
/** Sounds at moments, each played once as time runs forward past it. */
const cues = (list) => { let was = 0; list.sort((a, b) => a[0] - b[0]); return (t, live) => { if (live && t > was && t - was < 0.5) for (const [at, name, ...x] of list) if (at > was && at <= t) { sound.play(name, ...x); } was = t; }; };
let hopped = 0;
/** The signal leaps from one gap in the wrapping to the next, though not so sharply that it jars. */
const leap = (a, d, live) => { if (a <= 0) return a; const i = Math.floor(a / d), f = a / d - i, e = f ** 3 * (f * (6 * f - 15) + 10); if (live && i !== hopped) sound.play("hop", i, 0.8); hopped = i; return (i + f * 0.45 + e * 0.55) * d; };

/* ---------- the camera on a ride ---------- */
/** A view that glides along with a signal, always the right way up. rows: [time, { s: how far along, d: how far back, az, el, fov, look: a place to look at, or off: how far from the signal to look, tall and lap: how many times further back on a phone and on a laptop, fogs, close }]. Whatever a row leaves out stays as it was. */
const crane = (soft, rows) => {
  let was = { off: [0, 0, 0], fov: 46, tall: 1.4, lap: 1, fogs: 0.26, close: 0.3, el: 10, az: 180 };
  const all = rows.map(([t, r]) => { const q = { ...was, ...r }; if (r.plate) q.look = endings().at(-0.0007, 0.0004, 0); if (r.off) q.look = undefined; q.t = t; was = q; return { ...q, off: q.look ? sub(q.look, soft(q.s)) : q.off }; });
  const k = (f) => curve(...all.map((r) => [r.t, f(r)])), C = { s: k((r) => r.s), d: k((r) => Math.log(r.d)), x: k((r) => r.off[0]), y: k((r) => r.off[1]), z: k((r) => r.off[2]) };
  for (const n of ["az", "el", "fov", "tall", "lap", "fogs", "close"]) C[n] = k((r) => r[n]);
  const view = (t) => {
    const d = Math.exp(C.d(t)) * (tall() ? 1 : C.lap(t)), c = calm ? 0 : now.clock;
    const v = shot(add(soft(C.s(t)), [C.x(t), C.y(t), C.z(t)]), d, C.az(t) + 2.2 * Math.sin(c * 0.37), Math.min(84, C.el(t) + 1.3 * Math.sin(c * 0.29)), { tall: C.tall(t), fov: C.fov(t), fog: C.fogs(t) / d, near: d * 0.02 });
    v.close = v.d * C.close(t); return v;
  };
  return { s: C.s, view };
};
/** 0, then 1 from a to b, then 0 again, taking `soft` seconds at each end. */
const during = (t, a, b, soft = 1.2) => ease((t - a) / soft) * (1 - ease((t - b + soft) / soft));

/** What the first cell lets go of: it spreads out from its end, over the narrow gap, and lands on the second cell. */
const chemical = (age) => {
  const u = unit(sub(w.c2, w.bud)), x = unit([u[2], 0, -u[0]]), y = [0, 1, 0], far = Math.hypot(...sub(w.c2, w.bud)) - 0.0004, c = now.clock;
  for (let k = 0; k < 150; k++) {
    const h = (k * 0.618034) % 1, a = k * 2.399963, q = (age - h * 3.2) / (1.5 + h), go = ease(q); if (q <= 0 || q > 1.5) continue;
    const out = Math.sqrt((k + 0.5) / 150), from = 0.00017 * out, wide = from + 0.00016 * out * go, z = mix(w.bud, w.c2, 0), d = 0.00019 * Math.sqrt(1 - 0.8 * out * out) + (far - 0.00016) * go + 0.00006 * out * out * go;
    const p = add(add(add(z, u, d), x, Math.cos(a) * wide + 0.00001 * Math.sin(c * 3 + k)), y, Math.sin(a) * wide + 0.00001 * Math.cos(c * 2.6 + k * 2));
    w.dots.add(...p, 0.000034 * (0.8 + 0.5 * h), DYE.gold, 1.3 * Math.min(1, q * 8) * (1 - ease((q - 1.1) / 0.4)));
  }
};

/* ---------- down: from the left motor cortex to the right shin ---------- */
export const NECK = SECOND + toShin.at[toShin.pts.findIndex((p) => p[1] < 0.402)];
/** When things happen. Each question is a tenth of a second after the line before it. */
export const DOWN = { FIRE: 5.6, STRIP: 13, TRACT: 18, GROUPS: 23, CAPSULE: 28, STROKE: 32, STEM: 38, PYRAMID: 42, CROSSED: 49, RIGHT: 54, FEEL: 58, HORN: 69, GAP: 72.3, DRIFT: 77, LOWER: 82, SECOND: 84, ROOT: 88, SCIATIC: 95, SPLIT: 101, NECK: 107, SHIN: 112, END: 113.6, TWIGS: 120, PULL: 121.8, LIFT: 125, LAST: 135 };
const cordS = (y) => M.cord + (1.528 - y); // near enough: the cord is almost straight
/** Where the cord is cut across, as in the slice from the chapter about it. */
export const SLICE = L5 + 0.02;
/** A place on the cut face: how far to the side (1 is the left edge), and how far back. */
export const onFace = (side, back) => { const p = inCord(SLICE, side, back); return [p[0], SLICE + 0.0007, p[2]]; };
/** A place part of the way along a line across the cut face. */
export const faceWay = (list, k) => { const x = clamp(k) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)), f = x - i, [a, b] = [list[i], list[i + 1]]; return onFace(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); };
/** The cut face of the cord and the roots on each side, k from 0 to 1. */
export const face = (k) => put("white greyCut nerveOut rootBack rootFront drg", { s: k });
/** The order's way from the white matter to the front horn, and the pain's from the back root, by the back horn, to the other side. */
export const TO_HORN = [[-0.74, 0.22], [-0.66, 0.05], [-0.55, -0.15], [-0.5, -0.42]], PAIN_IN = [[-0.5, 0.84], [-0.46, 0.66], [-0.45, 0.5]], PAIN_OVER = evenly([[-0.45, 0.5], [-0.44, 0.2], [-0.33, -0.1], [-0.16, -0.29], [0, -0.33], [0.14, -0.45], [0.24, -0.7], [0.42, -0.82], [0.6, -0.74], [0.72, -0.46]].map((p) => [...p, 0]), 40), TOUCH_IN = [[-0.44, 0.87], [-0.33, 0.8], [-0.24, 0.72], [-0.17, 0.62]];
const DOWN_ROWS = [
  [0, { s: 0, off: [-0.0004, -0.0004, 0], d: 0.0165, az: 150, el: 12, fov: 50, fogs: 0.3, close: 0.2 }],
  [5.6, { s: 0, d: 0.0145, az: 156, el: 12 }],
  [7, { s: 0.006, off: [0, -0.001, 0], d: 0.021, az: 164, el: 17, close: 0.28 }],
  [9.6, { s: 0.02, look: [0.022, 1.668, -0.018], d: 0.1, az: 176, el: 16, fov: 44 }],
  [13, { s: 0.034, look: [0.027, 1.655, -0.016], d: 0.145, az: 184, el: 14, fogs: 0.2 }],
  [18, { s: 0.05, look: [0.023, 1.642, -0.013], d: 0.088, az: 176, el: 16, fogs: 0.24 }],
  [23, { s: M.capsule - 0.006, look: [0.0195, 1.63, -0.01], d: 0.069, az: 170, el: 24 }],
  [28, { s: M.capsule + 0.012, look: [0.0205, 1.622, -0.006], d: 0.06, az: 160, el: 20 }],
  [32, { s: M.midbrain - 0.006, look: [0.014, 1.613, -0.002], d: 0.1, az: 148, el: 14 }],
  [35, { s: M.midbrain + 0.006, look: [0.006, 1.597, -0.006], d: 0.105, az: 122, el: 10 }],
  [38, { s: M.pons + 0.006, look: [0.003, 1.585, -0.008], d: 0.1, az: 120, el: 8 }],
  [42, { s: M.pyramid + 0.008, look: [0.002, 1.566, -0.014], d: 0.066, az: 156, el: 8 }],
  [43, { s: M.pyramid + 0.012, look: [0.001, 1.556, -0.02], d: 0.06, az: 162, el: 10 }],
  [49, { s: M.cord + 0.004, look: [-0.0005, 1.54, -0.026], d: 0.052, az: 182, el: 14 }],
  [54, { s: cordS(1.49), look: [-0.001, 1.497, -0.024], d: 0.064, az: 186, el: 22 }],
  [58, { s: cordS(1.463), look: [-0.0005, 1.466, -0.026], d: 0.05, az: 183, el: 30 }],
  [60, { s: cordS(1.43), off: [0.002, -0.004, 0], d: 0.052, az: 182, el: 50, fov: 56, close: 0.5 }],
  [64.5, { s: cordS(1.19), off: [0.002, -0.008, 0], d: 0.05, az: 180, el: 60, fov: 58, close: 0.4 }],
  [67.4, { s: cordS(SLICE) - 0.006, look: [-0.0002, SLICE - 0.001, -0.0345], d: 0.043, lap: 1.28, az: 180, el: 76, fov: 44, close: 0.12 }],
  [69.2, { s: cordS(SLICE) + 0.0008, d: 0.041, el: 77 }],
  [70.9, { s: cordS(SLICE) + 0.009, look: [-0.0027, 1.1225, -0.0328], d: 0.02, lap: 1, az: 210, el: 48, close: 0.16 }],
  [72.5, { s: HAND - 0.0004, look: [-0.00277, 1.12, -0.0324], d: 0.0044, az: 250, el: 12, fov: 44, close: 0.2 }],
  [76.2, { s: HAND, look: [-0.00275, 1.12, -0.03235], d: 0.0033, az: 274, el: 7 }],
  [80, { s: HAND + 0.00001, look: [-0.0026, 1.1199, -0.0318], d: 0.0058, az: 268, el: 10 }],
  [84, { s: SECOND, look: [-0.0026, 1.1199, -0.0318], d: 0.0054, az: 258, el: 10 }],
  [86, { s: SECOND + 0.012, off: [0, -0.002, 0], d: 0.028, az: 236, el: 14, fov: 46, close: 0.3 }],
  [88, { s: SECOND + 0.06, look: [-0.055, 0.9, -0.03], d: 0.52, az: 208, el: 6, fogs: 0.2, tall: 1.15, lap: 1.25 }],
  [90.5, { s: SECOND + 0.15, look: [-0.05, 0.9, -0.03], d: 0.4, az: 204, el: 6 }],
  [95, { s: SECOND + 0.42, look: [-0.06, 0.74, -0.03], d: 0.5, az: 194, el: 6, tall: 1.15 }],
  [101, { s: SECOND + 0.69, look: [-0.088, 0.47, -0.045], d: 0.34, az: 208, el: 4 }],
  [107, { s: NECK + 0.01, look: [-0.105, 0.375, -0.04], d: 0.24, az: 252, el: 6 }],
  [108, { s: NECK + 0.014, look: [-0.1, 0.33, -0.03], d: 0.34, az: 262, el: 5 }],
  [111, { s: END - 0.045, look: [-0.097, 0.29, -0.02], d: 0.3, az: 304, el: 6 }],
  [113.4, { s: END, look: [-0.098, 0.265, -0.012], d: 0.17, az: 318, el: 6 }],
  [114.4, { s: END, d: 0.12, close: 0.12 }],
  [116.2, { s: END, d: 0.0135, plate: 1, az: 318, el: 7, close: 0.1, fogs: 0.1 }],
  [119.6, { s: END, d: 0.0112, plate: 1, az: 322, el: 5 }],
  [120.4, { s: END, d: 0.0135, plate: 1, az: 320, el: 5 }],
  [122.6, { s: END, look: [-0.082, 0.17, 0.034], d: 0.54, az: 302, el: 7, tall: 1.1, close: 0.3, fogs: 0.2 }],
  [125, { s: END, look: [-0.082, 0.165, 0.04], d: 0.56, az: 297, el: 6 }],
  [130.8, { s: END, look: [0, 0.87, -0.02], d: 2.5, az: 198, el: 3, fogs: 0.1 }],
  [135, { s: END, look: [0, 0.87, -0.02], d: 2.5, az: 188, el: 3 }],
];
let D_; const downRide = () => (D_ ??= crane(settleRoad(road, -0.02, END + 0.02, (s) => 4 + 30 * ease((s - SECOND - 0.01) / 0.2)), DOWN_ROWS));
const downCue = cues([[2.6, "charge", 2.6], [5.6, "fire"], [18.6, "whoosh", -0.4, 1.4], [27, "whoosh", 0.2, 1.2], [33, "whoosh", 0, 1.4], [44.6, "whoosh", -0.6, 0.9], [45.4, "whoosh", 0.6, 0.9], [58.6, "whoosh", 0, 2.2], [82, "charge", 1.8], [84, "fire"], [89.4, "whoosh", 0.3, 1.6], [96, "whoosh", -0.3, 1.8], [108, "whoosh", 0.4, 1.4], [121.6, "thump"], [121.65, "pull"], [126, "whoosh", 0, 2], ...Array.from({ length: 14 }, (_, i) => [71.9 + i * 0.16, "pop", i]), ...Array.from({ length: 9 }, (_, i) => [115.9 + i * 0.14, "pop", i + 3])]);
/** Comes and goes smoothly by the clock, whatever line is being said. */
const gently = (secs) => { let k = 0, was = 0; return (want) => { const dt = Math.min(0.1, Math.max(0, now.clock - was)); was = now.clock; k += Math.sign(want - k) * Math.min(Math.abs(want - k), dt / secs); return k; }; };
const weave = gently(2);
/** The way down as it's drawn on the whole body, where the two sides of the cord are shown further apart than they are. */
const wider = ([x, y, z]) => { const cord = ease((y - 0.97) / 0.07) * (1 - ease((y - 1.545) / 0.035)); return [x + (0.017 * Math.tanh(x / 0.0009) - x) * cord, y, z]; };
export const GAPS = [wider(toShin.pts[0]), toShin.pts.at(-1)];
export function down(t, live, st = {}) {
  downCue(t, live); now.dust = 1; now.plain = false; // what gives an answer away is held back below instead
  const R = downRide(), K = DOWN, c = now.clock, view = R.view(t), D = view.d, asked = st.b?.ask;
  const s0 = R.s(t), first = s0 <= HAND, s = s0 <= 0 || (s0 > HAND && s0 < SECOND) ? s0 : first ? leap(s0, 0.004, live && t > K.FIRE) : SECOND + leap(s0 - SECOND, 0.009, live && t < K.END), second = s >= SECOND - 1e-5;
  const charge = t < K.FIRE ? ease((t - 3.1) / 2.3) : 0, charge2 = t < K.SECOND ? ease((t - K.SECOND + 2) / 2) : 0, spent = t >= K.FIRE ? Math.exp(-(t - K.FIRE) * 0.9) : 0, spent2 = t >= K.SECOND ? Math.exp(-(t - K.SECOND) * 0.9) : 0;
  const alive = (t > K.FIRE && t < K.GAP + 0.1) || (t >= K.SECOND && t < K.END + 0.15), leg = ease((t - 85) / 3), swell = 0.85 + 0.15 * Math.sin(c * 3), end = ease((t - 126) / 2.5);

  /* what's round you */
  const brain = during(t, 7.2, 40, 2.4), deep = during(t, 15, 33, 3), stem = during(t, 28, 52, 3);
  put("lobes", { g: 0.24 * during(t, 7.2, 27, 3), half: 1 });
  put("motor", { g: 0.9 * during(t, 7.2, 21, 2.6), only: 1, dye: "#ff8a4a", glow: 0.75 * swell * during(t, 7.2, 20, 2.6) });
  put("ganglia", { s: deep > 0.5 ? 1 : 0, only: 1, busy: 0.5, dye: "#9a72d8", glow: 0.25 * deep });
  put("thalamus", { s: deep > 0.5 ? 1 : 0, only: 1, busy: 0.5, dye: C.touch, glow: 0.72 * swell * during(t, 18.5, 29, 1.6) });
  put("midbrain", { g: stem, glow: 0.5 * during(t, 32.6, 36.2), dye: "#ffb27a" }); put("pons", { g: stem, glow: 0.5 * during(t, 35.4, 39), dye: "#ffb27a" }); put("medulla", { g: stem, glow: 0.35 * during(t, 38.6, 43), dye: "#ffb27a" }); put("cerebellum", { g: 0.3 * during(t, 31, 46, 3) });
  // The last part of the cord is cut across, and seen from straight above, so that it's plain where on it you land.
  const cut = during(t, 65.2, 70.9, 1.2), cord = Math.max(during(t, 44, 67, 1.8), 0.5 * during(t, 84.5, 90, 2)), run = during(t, 48, 66, 2.4), from = Math.max(SLICE, road(s0)[1] + 0.03 * (1 - ease((t - 64) / 3)));
  put("cord", { g: cord, cut: t > 62 && t < 72 ? from : 9 }); put("spine", { g: Math.max((t < 58 ? 0.2 : 0.2 + 0.1 * ease((t - 58) / 2)) * run, 0.36 * during(t, 85, 97, 2.5)) }); put("roots", { g: Math.max(0.35 * run, during(t, 84, 97, 2)) });
  const there = t > K.HORN + 0.06 && !asked; // it has been let go to the front horn
  if (cut > 0) { face(cut); put("trDown", { s: cut, glow: 0.8 * swell * ease((t - 66.8) / 1) * (there ? 0.4 : 1), only: -1, dye: C.down }); if (there) put("hornFront", { s: cut, glow: 0.85 * swell, dye: "#ff9a4c" }); }
  if (t > 85 && end < 1) {
    const thigh = during(t, 86, 110, 3); put("pelvis", { g: 0.7 * thigh }); const inside = t > 115.1 && t < 120.8; put("femur patella shin foot", { s: t > 86.5 && !inside ? 1 : 0 }); put("nerves deepfib", { s: t > 86.5 && !inside ? 1 : 0, glow: 0.5 * during(t, 87, 109, 2), dye: "#ffcf6a" });
    put("hamstrings buttock", { g: 0.34 * during(t, 86.5, 102, 3) }); put("quads", { g: 0.3 * during(t, 86.5, 102, 3) }); put("calf shinMuscles", { g: 0.35 * during(t, 97, 115, 3) }); const flesh = t > 108.6 && !inside ? 1 : 0; put("tibialis", { s: flesh, g: flesh || inside ? 0 : 0.35 * thigh });
  }
  if (t > K.GAP - 2.5 && t < 86) put("bud", { s: 1, glow: Math.exp(-(((t - K.GAP - 0.4) / 0.8) ** 2)), dye: "#ff6a50" });

  /* fibres: what's ahead of you isn't drawn until you're nearly there */
  const open = weave(t > 42.25 || (t > 41.5 && asked && st.answered) ? 1 : 0), ahead = t > 47 ? 99 : open < 1 ? Math.min(Math.max(0.05, s0 + 0.03), M.pyramid + 0.016) + 0.07 * ease(open) : Math.max(M.pyramid + 0.086, s0 + 0.03);
  thread("left", t > 5.8 && t < 62 ? 1 : 0, { base: 0.13 + 0.07 * during(t, 7.5, 20, 2), fire: 0.5, till: Math.min(ahead, M.cord + 0.002) });
  thread("right", during(t, 29, 62, 4) * 0.8, { till: Math.min(ahead, M.cord + 0.002) });
  thread("feel", 0.5 * during(t, 17, 29, 3));
  thread("touch", Math.max(0.35 * during(t, 19, 30, 3), during(t, 52, 66.4, 1.6)), { base: 0.1 + 0.16 * during(t, 54, 59.5, 1.2) }); thread("pain", Math.max(0.3 * during(t, 19, 30, 3), during(t, 52, 66.4, 1.6)), { base: 0.1 + 0.16 * during(t, 54, 59.5, 1.2) });
  thread("cordDown", during(t, 45, 67.6, 1.6), { base: 0.34 - 0.14 * ease((t - 53) / 3), till: cordS(SLICE) });
  if (t < 12 || t > 70) crowd((t < 12 ? 1 - ease((t - 6) / 5) : ease((t - 70) / 2)) * (1 - leg), t < 12 ? D * 0.9 : 0);
  const branches = during(t, 111.8, 115.9, 0.6); if (branches > 0) { endings(); put("tree", { s: branches, glow: 0.45 + 0.5 * during(t, K.END, 116, 0.8), dye: "#ff9a3c" }); }
  w.mineWant = t < 86 && !(t > 66.6 && t < 70.8) ? 1 : 0; w.nextWant = t > 71 && end < 0.6 ? 1 : 0;
  const mu = w.mine.material.uniforms; mu.uAt.value = t > K.FIRE ? Math.min(s, HAND + Math.max(0, t - K.GAP) * 0.02) : -9; mu.uTill.value = ahead;
  const nu = w.next.material.uniforms; nu.uAt.value = t >= K.SECOND ? s - SECOND + Math.max(0, t - K.END) * 0.05 : -9; nu.uLong.value = 0.004 + 0.05 * leg; nu.uNear.value = 0.0012 + 0.004 * leg;
  if (t < 9) warm(w.first, charge, spent); if (t > 69.5 && t < 88) warm(w.second, charge2, spent2);

  const pull = ease((t - K.PULL) / 0.5) * (1 - 0.45 * ease((t - K.PULL - 2.2) / 2)); put("tibialis", { pull }); now.foot = 0.2 * leg - 0.5 * ease((t - K.PULL - 0.12) / 1.25);
  now.flash = Math.max(t > K.FIRE && t < K.FIRE + 1 ? Math.exp(-(t - K.FIRE) * 7) * 0.5 : 0, t > K.SECOND && t < K.SECOND + 1 ? Math.exp(-(t - K.SECOND) * 8) * 0.3 : 0) * (live ? 1 : 0);

  /* the signal */
  const land = ease((t - 66.5) / 1.5), hidden = during(t, 69.8, 71.2, 0.5), p = t > 66.5 && t < 70.6 ? (there ? onFace(...TO_HORN.at(-1)) : mix(road(s), onFace(...TO_HORN[0]), land)) : road(s), size = (1 - hidden) * (t > 107 && t < 112 ? 1 - ease(((st.away ?? 0) - 0.25) / 0.2) : 1) * Math.max(0.0001, Math.min(0.012, D * (0.036 + 0.026 * leg))) * (1 + 0.18 * Math.sin(c * 2.6)), dye = second ? DYE.out : DYE.down;
  lamp(p, second || t > K.SECOND - 2 ? DYE.out : DYE.down, Math.min(0.05, D * 0.16), Math.max(alive ? 0.85 + 0.15 * Math.sin(c * 9) : 0, charge * 0.7, charge2 * 0.7, t > K.END && t < K.PULL ? 0.8 : 0) * (1 - end));
  if (alive && leg > 0) w.over.add(...p, size * 2.6, dye, 0.3 * leg);
  if (alive && hidden < 0.98) spark(p, size, dye, (x) => ((second && s - x < SECOND) || (t > 66.9 && t < 70.6) ? null : road(Math.max(0, s - x))));
  const Q = w.dots, a = w.first.at, b = w.second.at;
  if (charge > 0) Q.add(...a, 0.0016 + 0.0028 * charge, DYE.down, charge * 0.5); if (spent > 0.01) Q.add(...a, 0.004 + (t - K.FIRE) * 0.012, DYE.down, spent * 0.9);
  if (charge2 > 0) Q.add(...b, 0.0006 + 0.0011 * charge2, DYE.out, charge2 * 0.5); if (spent2 > 0.01) Q.add(...b, 0.0015 + (t - K.SECOND) * 0.004, DYE.out, spent2 * 0.8);
  if (t > K.GAP && t < 81) chemical(t - K.GAP);
  // It splits, and runs out along every branch at once. Then one ending is seen from close by.
  if (t > K.END && t < 116.4) { const { paths } = endings(), u = ease((t - K.END) / 1.7); paths.forEach((pts, i) => { for (let j = 0; j < 7; j++) { const x = (u - j * 0.035) * 25; if (x > 0) { const a = Math.min(24, Math.floor(x)); w.over.add(...mix(pts[a], pts[a + 1], Math.min(1, x - a)), Math.min(0.0045, D * 0.032) * (1 - j / 9), DYE.out, 0.75 * (1 - j / 8) * (1 - ease((t - 115.6) / 0.8))); } } }); }
  const close = during(t, 114.7, 120.8, 0.6); if (close > 0) plate(Math.min(5, (t - 116) / 0.95), close, DYE);

  /* the whole road, at the end */
  if (t > 125.1) {
    const k = ease((t - 125.1) / 2); put("bones", { g: 0.36 * k }); put("cortex", { g: 0.3 * k, s: 0 }); put("cerebellum stem cord", { g: 0.36 * k }); put("femur patella shin foot", { s: k < 0.5 ? 1 : 0, g: k < 0.5 ? 0 : 0.7 }); put("tibialis", { s: 1, pull: 0.5 });
    const on = ease((t - 126.2) / 2); thread("wireDownR", on, { base: 0.7, fire: 0, till: SECOND });
    for (let x = 0.02; x < toShin.length; x += 0.004) w.dots.add(...wider(road(SECOND + x)), 0.012, DYE.out, 0.9 * on);
    // One order after another, changing colour where the second cell takes over, with a flash at each gap.
    const u = (c * 0.42) % 1.25, x = Math.min(1, u) * END; if (u < 1) { const q = wider(road(x)), col = x < SECOND ? DYE.down : DYE.out; w.over.add(...q, 0.034, col, 0.8 * on); w.over.add(...q, 0.013, DYE.white, 0.7 * on); }
    GAPS.forEach((g, i) => { const q = u - (i ? 1 : SECOND / END); w.over.add(...g, 0.02 + (q > 0 ? 0.05 * q : 0), DYE.gold, on * (0.45 + (q > 0 ? 0.6 * Math.exp(-q * 9) : 0))); });
  }
  return view;
}
/** Where a signal is, for the small figure. */
export const downAt = (t) => { const s = downRide().s(t); return [road(s), s >= SECOND ? C.out : C.down]; };

/* ---------- up: a touch and a pain from the right sole ---------- */
const TM = touch.mark, PM = pain.mark;
/** When things happen. Each question is a tenth of a second after the line before it. */
export const UP = { HOVER: 3, TWO: 6, HIT: 6.9, OUCH: 12, LEG: 20, GANGLION: 27, ROOT: 32, COLUMN: 38, BLUE: 42, GREEN: 46, MEDULLA: 53, SIDE: 58, THALAMUS: 63, STRIP: 70, ARRIVE: 67.4, LAST: 79 };
const TS = TM.column + 0.008, climbS = (y) => TM.column + 0.028 + (y - (L5 + 0.04)); // TS: at the top of the slice
const UP_ROWS = [
  [0, { s: 0, look: [-0.062, 0.05, 0.02], d: 0.38, az: 318, el: 5, fogs: 0.16, tall: 1.3 }],
  [3, { s: 0, look: [-0.064, 0.02, 0.064], d: 0.27, az: 306, el: 1 }],
  [6.9, { s: 0, look: [-0.064, 0.02, 0.064], d: 0.25, az: 299, el: 0 }],
  [8, { s: 0.02, look: [-0.065, 0.024, 0.052], d: 0.25, az: 295, el: 0 }],
  [12, { s: 0.2, look: [-0.075, 0.12, 0.004], d: 0.46, az: 262, el: 3, tall: 1.2, lap: 1.2 }],
  [16, { s: 0.62, look: [-0.07, 0.46, -0.03], d: 0.95, az: 214, el: 4, tall: 1.05, lap: 1.25, fogs: 0.14 }],
  [20, { s: 0.98, look: [-0.055, 0.66, -0.03], d: 1.15, az: 198, el: 4 }],
  [24, { s: TM.ganglion - 0.012, look: [-0.018, 0.99, -0.033], d: 0.12, az: 196, el: 10, tall: 1.4, lap: 1, fogs: 0.2 }],
  [27, { s: TM.ganglion + 0.002, look: [-0.0195, 0.984, -0.033], d: 0.05, az: 190, el: 10 }],
  [29.2, { s: TM.ganglion + 0.09, off: [0, 0.014, 0], d: 0.088, az: 184, el: 22 }],
  [31.4, { s: TM.root - 0.004, look: [-0.0007, SLICE - 0.0005, -0.0355], d: 0.046, az: 180, el: 70, close: 0.12 }],
  [33, { s: TM.root - 0.0037, d: 0.0445, el: 72 }],
  [35.4, { s: TS, look: [-0.0004, SLICE - 0.0005, -0.0355], d: 0.044, el: 70 }],
  [38, { s: TS + 0.012, look: [0, SLICE + 0.002, -0.036], d: 0.046, az: 180, el: 36 }],
  [42, { s: climbS(1.24), off: [0, 0.006, 0], d: 0.06, az: 182, el: 8, close: 0.3 }],
  [46, { s: climbS(1.43), off: [0, 0.004, 0], d: 0.056, az: 178, el: 6 }],
  [47, { s: climbS(1.45), off: [0, 0.002, 0], d: 0.058, az: 178, el: 6 }],
  [50, { s: TM.gracile - 0.012, look: [0, 1.556, -0.024], d: 0.06, az: 180, el: 6 }],
  [53, { s: TM.medulla - 0.002, look: [0.001, 1.563, -0.021], d: 0.056, az: 184, el: 10 }],
  [58, { s: TM.midbrain - 0.006, look: [0.006, 1.6, -0.014], d: 0.1, az: 176, el: 12 }],
  [62, { s: TM.thalamus, look: [0.014, 1.622, -0.014], d: 0.085, az: 166, el: 16 }],
  [63.4, { s: TM.thalamus + 0.0002, d: 0.083, az: 165 }],
  [67.4, { s: touch.length, look: [0.008, 1.66, -0.032], d: 0.18, az: 152, el: 24 }],
  [70.2, { s: touch.length, look: [0.001, 1.645, -0.02], d: 0.33, az: 142, el: 34, fogs: 0.1 }],
  [75.5, { s: touch.length, look: [-0.02, 0.84, 0.02], d: 2.3, az: 226, el: 5, tall: 1.4, lap: 1.35, fogs: 0.1 }],
  [79, { s: touch.length, look: [-0.02, 0.81, 0.02], d: 2.05, az: 234, el: 5 }],
];
/** Where the pain is while the touch is at s, so that the two keep level however different their roads. It waits at its first gap until the question about it. */
const level = curve(...["skin", "enters", "ganglion"].map((k) => [TM[k], PM[k]]), [TM.root - 0.006, PM.root - 0.0062], [TM.root - 0.0036, PM.root - 0.0038], [TM.root + 0.001, PM.cross - 0.003], [TM.column, PM.cross + 0.006], [TS, PM.column - 0.005], [TM.column + 0.03, PM.column + 0.02], [TM.gracile, PM.medulla - 0.014], [TM.medulla, PM.medulla + 0.006], [TM.pons, PM.pons], [TM.midbrain, PM.midbrain], [TM.thalamus, PM.thalamus], [touch.length, pain.length]);
let U_; const upRide = () => (U_ ??= crane(settleRoad((s) => along(touch, s), 0, touch.length, (s) => 4 + 26 * (1 - ease((s - TM.enters + 0.2) / 0.19))), UP_ROWS));
const upCue = cues([[6.9, "ouch"], [12.4, "whoosh", 0, 1.8], [21, "whoosh", 0.2, 1.6], [34.4, "whoosh", -0.5, 1], [39, "whoosh", 0, 2], [51.4, "whoosh", -0.5, 1.2], [56, "whoosh", 0, 1.2], [64, "whoosh", 0, 1.6], [67.4, "ask"], [71, "whoosh", 0, 2.2], [75.4, "thump"]]);
/** The way in on the right, as it's drawn beside the cut cord: along the back root, to where it meets the cord. */
let R_; const rootIn = (u) => { if (!R_) { const y = SLICE - 0.0035, [x0, , z0] = inCord(y, -1, 0), g = [x0 * 2.45, y - 0.0012, z0 - 0.0024], m = [x0 * 1.4, y - 0.0007, z0 + x0 * 0.95], e = inCord(y, -0.64, 0.88); R_ = evenly([g, mix(mix(g, m, 0.5), mix(m, e, 0.5), 0.5), e], 60); } const x = clamp(u) * 59, i = Math.min(58, Math.floor(x)); return mix(R_[i], R_[i + 1], x - i); };
let height = 1;
/** Just above the signals, at the edge of the cord. side: 1 is the left. */
export const beside = (side) => () => inCord(Math.min(1.5, height + 0.004), side * 1.12, 0);
export function rise(t, live, st = {}) {
  upCue(t, live); now.dust = 1; now.plain = false;
  const R = upRide(), K = UP, c = now.clock, view = R.view(t), D = view.d, asked = st.b?.ask, swell = 0.85 + 0.15 * Math.sin(c * 3);
  const s0 = R.s(t), leg = 1 - ease((t - 22) / 3), s = leap(s0, leg > 0.5 ? 0.012 : 0.004, live && t > K.HIT && t < K.ARRIVE);
  const end = ease((t - 70.6) / 2), going = ease((t - K.HIT) / 0.2) * (1 - ease((t - K.ARRIVE) / 0.8));

  /* the leg */
  if (t < 27.5 || end > 0) {
    const on = t < 27.5 ? 1 - ease((t - 23.5) / 3) : end, bone = t > 70 || t < 23.5;
    if (t < 9.5) put("pin", { s: 1, glow: t < K.HIT ? 0.5 * swell : 0.2, dye: "#ffd27a" });
    put("foot femur patella shin", { s: bone ? 1 : 0, g: bone ? 0 : on }); put("nerves deepfib", { g: 0.25 * on }); put("calf shinMuscles tibialis", { g: 0.4 * on }); if (t > 8) put("quads hamstrings buttock", { g: 0.34 * on });
  }
  thread("upTouch upPain", t < 30 ? 1 : 0, { base: 0.3 + 0.35 * during(t, 12.5, 22, 2), till: t < 12.5 ? s0 + 0.02 + 0.9 * ease((t - 11) / 3) ** 3 : 99 });
  put("pelvis", { g: 0.5 * during(t, 12, 27, 3) }); put("spine", { g: Math.max(0.42 * during(t, 13, 24, 3), 0.11 * during(t, 20, 30.6, 2), 0.2 * during(t, 38, 53, 3)) }); put("roots", { g: 0.3 * during(t, 20, 30.6, 3) });
  // The swelling is a real one, with a window in it. Each signal lights up its own cell as it goes by.
  const gang = during(t, 21.6, 30, 1); if (gang > 0) { ganglion(); const by = Math.exp(-(((s - TM.ganglion) / 0.007) ** 2)); put("drgShell drgRest", { s: gang }); put("drgB drgG", { s: gang, glow: 0.35 + 0.9 * by }); }

  /* the cord, cut across where they come in */
  const cut = during(t, 28, 39.4, 1.2), over2 = asked ? 0 : ease((t - 32.05) / 0.01), inside = ease((t - 32.5) / 1.9), up = ease((t - 35.3) / 1.5);
  if (cut > 0) { face(cut); put("rootBack", { glow: 0.3, only: -1 }); if (over2) { put("trPain", { s: cut, glow: 0.7 * swell, only: 1, dye: C.pain }); put("trTouch", { s: cut, glow: 0.8 * swell * ease((inside - 0.8) / 0.2), only: -1, dye: C.touch }); } }
  put("cord", { g: Math.max(during(t, 18, 29.8, 2) * 0.7, during(t, 38.5, 56, 1.6)) });

  /* the brainstem and the brain */
  const stem = during(t, 46, 64, 3.5); put("medulla", { g: stem, glow: 0.35 * during(t, 48.4, 54), dye: "#ffb27a" }); put("pons midbrain", { g: stem }); put("cerebellum", { g: 0.22 * during(t, 48, 60, 3) });
  const deep = during(t, 57, 66.6, 2.4); put("thalamus", { g: deep, glow: 0.95 * swell * during(t, 58.8, 66, 1.4), dye: "#ffd27a", only: 1 }); put("ganglia", { g: 0.35 * deep, only: 1 });
  const whole = ease((t - 65) / 2.6); if (t > 64.5) { const lit = ease((t - K.ARRIVE) / 1), solid = t > 66.4; put("cortex", { s: solid ? 1 : 0, g: solid ? 0 : 0.25 * whole, busy: 0.7 }); put("cerebellum stem", { s: solid ? 1 : 0, g: solid ? 0 : 0.3 }); put("sensory parietal", { only: 1, dye: C.touch, glow: 0 }); put("sensory", { glow: 0.72 * lit * (1 - 0.7 * end) });
    const at = touch.pts.at(-1), q = (c * 0.55) % 1; w.over.add(at[0], at[1] + 0.003, at[2], 0.012 + 0.024 * q, DYE.touch, lit * (1 - q) * (1 - end)); w.over.add(at[0], at[1] + 0.003, at[2], 0.0045, DYE.white, 0.7 * lit * (1 - end)); }

  /* fibres. Nothing shows which way they go until it has been asked. */
  thread("touch", during(t, 36.3, 67, 1.6), { base: 0.2 + 0.1 * during(t, 38, 43), till: Math.min(99, s0 + 0.03 + 0.2 * ease((t - 36) / 3) + 2 * ease((t - 53) / 2)) });
  thread("pain", during(t, 36.3, 67, 1.6), { base: 0.2 + 0.1 * during(t, 42, 47), till: Math.min(99, level(s0) + 0.03 + 0.2 * ease((t - 36) / 3) + 2 * ease((t - 53) / 2)) });
  thread("cordDown", 0.35 * during(t, 38, 49, 2.4)); thread("feel", 0.6 * during(t, 62, 68, 2), { base: 0.14 });

  /* the two signals */
  const p = along(touch, s), q = along(pain, level(s)), size = Math.min(0.02, D * (0.03 - 0.013 * leg * ease((D - 0.3) / 0.5))) * (1 + 0.16 * Math.sin(c * 2.6));
  // Seen from far off the two would run into one, so they're drawn a little further apart, across the picture.
  const across = new T.Vector3(-1, 0, 0).applyQuaternion(view.q).toArray(), more = Math.max(0, D * (t > 40 ? 0.015 : 0.0095) - apart(s) * Math.abs(across[0])) * Math.max(1 - ease((t - 29) / 2.5), during(t, 55, 68, 2));
  let A = add([p[0] + apart(s), p[1], p[2]], across, more), B = add([q[0] - apart(s), q[1], q[2]], across, -more); height = p[1];
  // Beside the cut cord they come in along its back root, and go on over the cut face.
  const near = t > 29.5 && up < 1, seen = near ? Math.max(ease((t - 29.5) / 0.4), 0) : 1 - during(t, 29.1, 29.7, 0.4);
  if (near) { const u = ease((t - 29.5) / 2.4), a = mix(rootIn(u), faceWay(TOUCH_IN, inside), ease(inside * 5)), b = over2 ? onFace(...PAIN_OVER.at(-1)) : rootIn(u - 0.3); A = mix(a, A, up); B = mix(b, B, up); }
  lamp(A, DYE.touch, Math.min(0.05, D * 0.16), going * (0.8 - 0.5 * leg));
  if (near) { if (seen > 0.02) { spark(A, size * seen, DYE.touch, () => null); spark(B, size * seen, DYE.pain, () => null); } }
  else if (going > 0.05 && t > K.HIT && seen > 0.02) { spark(A, size * seen, DYE.touch, (x) => (s - x < 0 ? null : add(add(along(touch, s - x), [apart(s - x), 0, 0]), across, more * (1 - x / (size * 7))))); spark(B, size * seen, DYE.pain, (x) => (level(s) - x < 0 ? null : add(add(along(pain, level(s) - x), [-apart(s - x), 0, 0]), across, -more * (1 - x / (size * 7))))); }
  if (t > K.HIT && t < K.HIT + 2.4) { const k = t - K.HIT; for (const d of [0, 0.35]) if (k > d) w.over.add(...touch.pts[0], 0.008 + (k - d) * 0.03, d ? DYE.touch : DYE.pain, Math.exp(-(k - d) * 2.2)); }

  /* how the foot is held: lowered on to the pin, and at the end snatched away */
  const land = ease(t / 2.8) * 0.8 + 0.2 * ease((t - K.TWO - 0.4) / 0.5); now.foot = -0.3 * (1 - land) + 0.05 * land;
  if (t > 69) { const away = ease((t - 72.6) / 1.7); now.hip = -0.72 * away; now.knee = 1.18 * away; now.foot = -0.12 * away; put("bones", { g: 0.36 * end }); put("leg", { g: 0 }); put("cord", { g: 0.5 * end }); thread("wireTouchR wirePainR", 0.9 * ease((t - 71.5) / 2), { base: 0.35 }); }
  return view;
}
export const riseAt = (t) => { const s = upRide().s(t); return [along(touch, s), C.touch, along(pain, level(s)), C.pain]; };

/* ---------- the knee jerk ---------- */
export const JERK = { REST: 0, TAP: 1, SPINDLE: 2.4, UP: 7, CORD: 9.5, DOWN: 15, KICK: 16, LAST: 19 };
const jerkCue = cues([[0.98, "knock"], [2.2, "charge", 0.7], [9.6, "fire"], [16, "thump"], [16.05, "pull"], ...Array.from({ length: 8 }, (_, i) => [8.9 + i * 0.09, "pop", i])]);
const BENT = 1.36, orange = "#ff7d1c";
/** A right leg hanging from someone who's sitting down, and what there is of them. o: kick, 0 to 1 and more; tug, how far the muscle is stretched; fire, how hard it's pulling; lit, a part to light. */
export function leg(st, { kick: up = 0, tug = 0, fire = 0, clear = 0, see = 0, sit, head = 0 } = {}) {
  // At the start of the chapter it's seen to sit down. Anywhere else, coming from a leg that stands, it isn't drawn until it has.
  const on = sit !== undefined || st.sc.age > 0.5 || st.sc.sat ? 1 : 0; if (on) st.sc.sat = 1; now.hip = -1.42 * (sit ?? 1); now.knee = BENT * (sit ?? 1) - 0.64 * up - 0.03 * tug + 0.012 * Math.sin(now.clock * 1.1); now.foot = 0.3 + 0.12 * up;
  put("femur patella shin foot", { s: on }); put("pelvis", { s: on * (1 - see), g: 0.7 * see }); put("spine", { g: 0.75 }); put("skull", { g: 0.34 * head }); put("skeleton", { g: 0.16 }); put("cortex cerebellum stem", { g: 0.22 * head }); put("cord", { s: 1, glow: 0.35, dye: "#ffcf6a" }); put("roots", { s: 1 });
  put("quads", { s: on * (1 - clear), g: clear, glow: Math.max(fire, tug * (0.75 - 0.4 * clear)), dye: fire > tug * 0.5 ? orange : C.touch }); put("hamstrings", { s: 0, g: 0.75 * on }); put("calf", { g: 0.45 * on });
  thread("spindleUp kickDown", on, { base: 0.3 });
}
const WIDE = (o = {}) => shot(tall() ? o.at ?? [-0.085, 0.8, 0.29] : [-0.085, 0.72, 0.15], 1, (o.az ?? -47) + 3 * Math.sin(now.clock * 0.3), o.el ?? 7, { fog: 0.1, fit: o.fit ?? (tall() ? 0.92 : 1.24), wide: o.wide ?? 0.83 });
/** At full speed: a tap, a flash up to the cord and back, and a kick. st.tap: when the hammer starts to fall, by st.age. */
export function tapped(dt, st) {
  const { b } = st; if (b.self && st.tap === undefined && st.k > b.self) st.tap = st.age; const a = st.tap === undefined ? -1 : st.age - st.tap, hit = a - 0.2, up = swing(hit - 0.16);
  const tug = ramp(hit, 0, 0.05) * (1 - ramp(hit, 0.1, 0.3)), fire = ramp(hit, 0.13, 0.2) * (1 - ramp(hit, 0.4, 0.9)); const sit = ramp((st.sc.up = (st.sc.up ?? 0) + dt), 0.3, 2.3); leg(st, { kick: up, tug, fire, sit }); strike(a, ramp(sit, 0.8, 1));
  if (hit > 0 && st.hit !== st.tap) { st.hit = st.tap; sound.play("knock"); setTimeout(() => sound.play("thump"), 170); }
  const flash = (path, k, dye) => { if (k > 0 && k < 1) for (let j = 0; j < 14; j++) { const s = k * 1.25 - j * 0.03; if (s > 0 && s < 1) w.over.add(...posed(along(path, s * path.length)), 0.017 * (1 - j / 18), dye, 0.8 * (1 - j / 15)); } };
  flash(stretch, hit / 0.11, DYE.touch); flash(kick, (hit - 0.1) / 0.11, DYE.out);
  return WIDE();
}
/** What comes down from the brain to hold the reflex back, and where it gets cut. */
const holds = () => { const end = motor.at.findIndex((_, i) => motor.pts[i][1] < L3 + 0.004); cable("holds", { pts: motor.pts.slice(0, end), at: motor.at.slice(0, end) }, 0.0046, C.down, { gap: 0.16, long: 0.035, speed: 0.22, seed: 0.4, thin: 2 }); return [motor.at[motor.at.findIndex((_, i) => motor.pts[i][1] < 1.34)]]; };
export const NERVECUT = () => posed(along(kick, kick.length * 0.5)), HOLDSCUT = () => along(motor, holds()[0]);
/** In slow motion, and standing back from it. */
export function jerk(t, live, st) {
  jerkCue(t, live); const { b } = st, c = now.clock, pull = t - JERK.KICK, ask = !!b.ask, q = st.answered ? st.since : 0;
  let up = swing(pull), fire = ease(pull / 0.25) * (1 - ease((pull - 0.5) / 1.1)), tug = ease((t - 1) / 0.15) * (1 - ease((t - 3.2) / 1.2)), clear = ramp(t, 1.15, 1.7) * (1 - ramp(t, 3.6, 4.6)), part = null;
  // No kick, and then too big a one.
  if (b.tell) { const hit = (at, k) => { const a = st.age - at; if (a > -0.6 && a < 1.6) strike(a + 0.2, ramp(a, -0.6, -0.3) * (1 - ramp(a, 0.9, 1.5))); return swing(a - 0.16) * k; }, A = (word, late) => st.age - reached(st, word) + late, big = A("Too big", 0.5), small = A("healthy people", 0.2), more = A("compare", 0), go = (at) => ramp(st.age - at, 0.12, 0.2) * (1 - ramp(st.age - at, 0.5, 1.1)); up = hit(A("No kick", 0.9), 0.035) + hit(big, 1.55) + hit(small, 0.5) + hit(more, 0.95); fire = Math.max(go(big), 0.6 * go(small), 0.8 * go(more)); }
  // The brain can turn it up or down: two taps the same, and two different kicks.
  const turned = b.news ? heard(st, "it can turn") : -9; if (turned > -0.5) { const one2 = turned - 0.3, two = turned - 1.9, a = two > -0.4 ? two : one2; strike(a + 0.2, ramp(one2, -0.6, -0.2) * (1 - ramp(two, 1.2, 1.8))); up = swing(one2 - 0.16) * 1.1 * (1 - ramp(two, -0.3, 0)) + swing(two - 0.16) * 0.35; fire = 0.9 * ramp(one2, 0.12, 0.2) * (1 - ramp(one2, 0.5, 1.1)) + 0.35 * ramp(two, 0.12, 0.2) * (1 - ramp(two, 0.5, 1.1)); }
  const less = b.head && st.answered ? heard(st, "Damage to") : -9; if (less > 0) { const a = (less - 1.3) % 3.4; if (less > 0.9) strike(a, ramp(less, 0.9, 1.2)); up = swing(a - 0.34) * 0.06; fire = 0; } else
  if (b.head && q > 1.4) { const a = (q - 1.4) % 4.2; strike(a, 1 - ramp(a, 1.6, 2.4)); up = swing(a - 0.34) * 1.5; fire = ramp(a, 0.32, 0.4) * (1 - ramp(a, 0.7, 1.3)); if (a < 0.02) sound.play("knock"); }
  if (b.parts) { const k = st.k, lit = (x, y) => ramp(k, x, x + 0.05) * (1 - 0.65 * ramp(k, y, y + 0.05)); part = [lit(0.3, 0.44), lit(0.44, 0.56), lit(0.56, 0.8), lit(0.8, 2)]; fire = part[3] * 0.8; clear = 1 - part[3]; }
  leg(st, { kick: up, tug, fire, clear, head: b.news || b.head ? 1 : 0, see: b.parts || ask ? 0 : ramp(t, 4, 5.5) * (1 - ramp(t, 13, 14.5)) });
  if (t < 2.4) strike(t < 1 ? -0.3 * (1 - ramp(t, 0.5, 1)) + 0.2 * ramp(t, 0.75, 1) : 0.2 + (t - 1) * 0.35, ramp(t, 0.5, 0.56) * (1 - ramp(t, 1.45, 1.8)));
  const near = clear * (b.parts ? 0 : 1); if (near) { sensor(); put("fibres", { s: near, glow: 0.2, dye: "#ffb0a0" }); put("coil", { s: near, glow: near * tug * (0.75 + 0.35 * Math.sin(c * 7)), dye: C.touch }); const p = posed(SENSOR); haze(p, 0.03, DYE.touch, 0.5 * near * tug); }
  const a = curveJ(t) * stretch.length, d = curveK(t) * kick.length, on = (path, s) => posed(along(path, s)), P = on(stretch, a), D = on(kick, d);
  const big = lerp(0.0035, 0.008, ramp(t, 3, 4)) * (1 - 0.55 * ramp(t, 7.4, 8.6)), big2 = lerp(0.0035, 0.01, ramp(t, 9.8, 11.5));
  if (t > 2.5 && a < stretch.length) { spark(P, big, DYE.touch, (x) => (a - x < 0 ? null : on(stretch, a - x))); lamp(P, DYE.touch, lerp(0.006, 0.03, ramp(t, 3, 4.5)), 0.8); }
  if (t > 9.4 && d < kick.length) { spark(D, big2, DYE.out, (x) => (d - x < 0 ? null : on(kick, d - x))); lamp(D, DYE.out, 0.03, 0.8); }
  if (part) { if (part[0]) for (const [x, y, z] of [[0, 0, 0], [0.012, 0.05, 0.004], [-0.006, -0.05, 0.003], [0.02, -0.015, 0.006], [0.016, 0.1, 0.004]]) w.over.add(...posed([SENSOR[0] + x, SENSOR[1] + y, SENSOR[2] + z]), 0.034, DYE.touch, 0.9 * part[0]); if (part[1]) for (let j = 0; j < 40; j++) { const u = (j / 40 + c * 0.05) % 1, s = on(stretch, u * stretch.length); haze(s, 0.026, DYE.gold, 0.55 * part[1]); if (j < 2) w.over.add(...on(j ? kick : stretch, ((c * 0.45 + j / 2) % 1) * 0.5), 0.03, j ? DYE.out : DYE.touch, 0.9 * part[1]); } if (part[2]) w.over.add(...inCord(L3, 0, 0), 0.05 + 0.006 * Math.sin(c * 4), DYE.gold, 0.95 * part[2]); }
  // Afterwards the news goes on up to the brain, but the leg has already kicked.
  if (b.news && q) { const from = touch.at.findIndex((_, i) => touch.pts[i][1] > L3 && touch.at[i] > touch.mark.root), s0 = touch.at[from], u = ramp(q, 1.2, 4.2), s = lerp(s0, touch.length, u), road2 = (x) => (x < s0 ? null : along(touch, x)); put("cortex", { g: 0.5, glow: ramp(q, 4, 4.8) * 0.8, dye: C.touch }); if (u < 1 && q > 1.2) spark(along(touch, s), 0.012, DYE.touch, (x) => road2(s - x)); if (q > 4) w.over.add(...touch.pts.at(-1), 0.05, DYE.touch, 0.8 * Math.exp(-(q - 4) * 0.5)); }
  // What holds the reflex back comes down from the brain. With that cut, the leg is far too quick.
  if (b.head && q) {
    const [g] = holds(), k = ramp(q, 0.9, 1) * (less > -0.5 ? 0 : 1), nerve = kick.length * 0.5; wireOn("holds", ramp(q, 0, 0.4), { gone: k ? g : 99, wide: 0.008, hot: 1.1 * Math.exp(-Math.max(0, q - 1) * 0.4), head: (q - 0.9) * 0.5 }); if (k) w.over.add(...along(motor, g), 0.05, DYE.gold, 0.9 * Math.exp(-(q - 0.9) * 1.2));
    if (less > -0.2) { thread("kickDown", 1, { gone: nerve }); w.over.add(...posed(along(kick, nerve)), 0.034 + 0.004 * Math.sin(c * 5), DYE.down, 0.95 * ramp(less, -0.2, 0.2)); }
  }
  if (turned > -1) { holds(); wireOn("holds", ramp(turned, -1, -0.3)); }

  // Close in on the knee, into the muscle, back along the thigh with the signal, and up to the cord. Then down again with the order, and out to see the kick.
  const wide = WIDE(b.tell ? { wide: 0.96, at: [-0.085, 0.8, 0.33] } : {}), tall2 = WIDE({ at: [-0.05, 0.985, 0.26], fit: 1.68, az: -58 }); if (b.news || b.head) return between(wide, tall2, ramp(q, 0, 2.2)); if (ask || b.parts || b.tell || t >= 15.3) return wide;
  const sway = 4 * Math.sin(c * 0.27), at = posed([-0.083, 0.44, 0.0]); let v = shot(at, 0.34, -58 + sway, 8, { fog: 0.2 });
  v = between(v, shot(posed(SENSOR), 0.098, -72 + sway, 16, { fog: 0.4 }), ramp(t, 1.15, 2)); v = between(v, shot(P, lerp(0.4, 0.3, ramp(t, 4.5, 7)), lerp(-72, -104, ramp(t, 3.4, 8)) + sway, 10, { fog: 0.2 }), ramp(t, 2.95, 4)); v = between(v, shot(inCord(L3, 0, 0), 0.15, -125 + sway, 14, { fog: 0.5 }), ramp(t, 6.8, 8.5));
  if (t > 9) { v = between(shot(inCord(L3, 0, 0), 0.16, -125 + sway, 14, { fog: 0.5 }), shot(D, 0.44, lerp(-112, -74, ramp(t, 10, 14)) + sway, 9, { fog: 0.18 }), ramp(t, 9.3, 11.2)); v = between(v, wide, ramp(t, 12.6, 15.3)); }
  return v;
}
const curveJ = curve([2.4, 0], [3, 0.01], [7, 0.86], [8.7, 1]), curveK = curve([9.6, 0], [10.5, 0.02], [15, 0.9], [16, 1]);
