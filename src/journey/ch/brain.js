// Chapter 3: a tour of the brain. One slow walk round it: the outside from the left, the middle with one half gone, underneath, and back.
import { hex } from "../gfx.js";
import { ease, MIX } from "../maths.js";
import { depart, now, put, shot, tall, thread, w } from "../stage.js";
import { DYE } from "../rides.js";
import { BRAIN, halved, outside, SPOTS, wave } from "../sets.js";
import { LID, more } from "./more.js";
import { opened, TOP, wrapped } from "./wrappings.js";

const clamp = (v) => Math.min(1, Math.max(0, v));
const sway = (k = 3, v = 0.2) => k * Math.sin(now.clock * v);
/** Goes on turning slowly while a line is said, and settles if it's left. */
const drift = (st, most = 9) => 1.6 * most * (1 - Math.exp(-st.age / 9));
/** From 0 to 1, starting so far through the line and taking so many seconds. */
const since = (st, k, secs = 1.4) => ease((st.age - k * (st.T ?? 5)) / secs);
/** The same through the explanation of an answer, counted from its first word. Before that it's 0. */
const told = (st, k, secs = 1.2) => { if (!st.answered || st.T === undefined) return 0; st.first ??= st.then?.at ?? 1.3; return ease((st.age - st.first - k * (st.T - 2.8)) / secs); };
const during = (a, b = 9) => (st) => told(st, a, 0.02) === 1 && told(st, b, 0.02) < 1;
const on = (a, b = 9) => (st) => st.k >= a && st.k < b;
/** A question is asked over one picture and answered over another, which the camera sets off for once it's answered. */
const reveal = (ask, tell, secs = 2.6) => (dt, st) => { if (st.answered && !st.went) { st.went = 1; depart(secs); } return (st.answered ? tell : ask)(dt, st); };
/** On a wide screen the height is what runs out: how many metres of it have to fit. */
const low = (m) => (tall() ? undefined : m);
/** Through the dark: the last picture goes out, and the new one is there when the light comes back. */
const dip = (dt, st, old, next) => {
  if (st.age < 0.3 && old) { now.dark = ease(st.age / 0.28); return old(dt, st); }
  const view = next(dt, st); if (st.age < 0.75) { now.u = 1; now.dark = 1 - ease((st.age - 0.5) / 0.25); } if (st.age < 0.5) for (const p of Object.values(w.parts)) for (const k of ["s", "g", "map", "glow"]) p.now[k] = p.want[k]; return view;
};
/** Lights moving along a path, from one end to the other. f: how strong each is, if they aren't all alike. */
const stream = (list, n, dye, much, o = {}) => { if (much > 0.01) for (let i = 0; i < n; i++) { const f = (now.clock * (o.pace ?? 0.3) + i / n) % 1, a = i * 2.4, r = o.loose ?? 0.0008, p = part(list, f); (o.top ? w.over : w.dots).add(p[0] + r * Math.cos(a), p[1] + r * Math.sin(a), p[2] + r * Math.sin(a * 1.7), o.size ?? 0.0045, dye, much * Math.min(1, f * 7, (1 - f) * 7)); } };
const WHOLE = () => ({ fog: 0.3, wide: 0.19, fit: low(0.205) });
const COL = { frontal: "#ff9a5c", parietal: "#5cb0ff", temporal: "#7fdca4", occipital: "#c79bff" }, RED = "#ff5a3c", BLUE = "#4aa2ff", GOLD = "#ffc83c", VIOLET = hex("#b88fff"), MIST = hex("#8c99b8");

/* ---------- places on the left half, from the model ---------- */
/** The bottom of the central sulcus, and the crests of the strips either side of it, from the top of the head down. */
const SULCUS = [[0.0167, 1.6896, -0.0326], [0.0263, 1.6878, -0.0258], [0.0327, 1.6865, -0.0265], [0.0385, 1.6849, -0.0246], [0.0412, 1.6818, -0.0215], [0.0446, 1.679, -0.0158], [0.0486, 1.6753, -0.0149], [0.0497, 1.6698, -0.0155], [0.0541, 1.6675, -0.0083], [0.056, 1.665, -0.0049], [0.0572, 1.6605, -0.0021], [0.0583, 1.655, 0.0005], [0.058, 1.652, 0.0026], [0.0583, 1.6486, 0.0049], [0.0593, 1.6455, 0.0066], [0.0594, 1.642, 0.0075]];
const MOVE = [[0.0139, 1.6977, -0.0157], [0.0219, 1.6936, -0.0165], [0.0314, 1.6907, -0.0184], [0.0386, 1.685, -0.0135], [0.0461, 1.6787, -0.0045], [0.0519, 1.6724, 0.0005], [0.0555, 1.663, 0.0065], [0.0584, 1.6542, 0.0125], [0.059, 1.6453, 0.016], [0.059, 1.6385, 0.0125]];
const FEEL = [[0.0132, 1.6935, -0.0377], [0.0217, 1.6938, -0.0325], [0.0307, 1.69, -0.0345], [0.0392, 1.6855, -0.0335], [0.0468, 1.68, -0.027], [0.0549, 1.6746, -0.0235], [0.0597, 1.6656, -0.015], [0.0621, 1.6574, -0.0085], [0.0632, 1.6487, -0.003], [0.0585, 1.6413, 0.004]];
const LEG = 0.02, HAND = 0.47, FACE = 0.82;
const part = (list, k, out = 1) => { const x = clamp(k) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)), p = MIX(list[i], list[i + 1], x - i); return [p[0] * out, 1.62 + (p[1] - 1.62) * out, p[2]]; };
/** Light running along a groove, as far as k. */
const groove = (k, dye = DYE.gold, much = 1) => { if (k <= 0) return; for (let i = 0; i < 110; i++) { const f = i / 110; if (f > k) break; const run = 0.6 + 0.4 * Math.sin(f * 26 - now.clock * 2.4); w.dots.add(...part(SULCUS, f, 1.05), 0.0036, dye, much * 0.3 * run * clamp((k - f) * 12)); } };
const mark = (p, dye, much = 1) => { w.over.add(...p, 0.012 + 0.001 * Math.sin(now.clock * 3), dye, 0.6 * much); w.over.add(...p, 0.0045, DYE.white, 0.9 * much); };

/* ---------- the outside ---------- */
const cerebrum = (dt, st) => {
  outside({ busy: 0.5 }); put("cerebellum stem", { busy: 0 });
  // A soft light passes over the cerebrum from front to back.
  const k = clamp((st.age - 0.2) / 3.4); put("cortex", { glow: 0.75 * Math.sin(Math.PI * k), dye: "#ffb48c", spot: [0.05, 1.655, 0.075 - 0.17 * k, 0.045] });
  return shot(BRAIN, 0.34, 128 - 12 * ease((st.age + (st.lead ? 0 : 2)) / 9) + sway(2), 13, WHOLE());
};
/** The top is lifted off, to see how thin the folded layer is. Then it's put back, and the brain is packed into the skull. */
const packed = (dt, st) => {
  more(); const up = since(st, 0.02, 1.5), back = since(st, 0.5, 1.2), off = up * (1 - back), k = since(st, 0.56, 2.4);
  if (back < 1) { if (!st.lid) for (const n of [...LID, "cutRind", "cutWhite"]) if (w.parts[n]) w.parts[n].now.s = st.lid = 1; opened(TOP - 0.0004, 0.85 * since(st, 0.2, 0.8) * (1 - back)); put(LID.join(" "), { s: 1, above: TOP - 0.0004, away: [0, 0.055 * off, -0.01 * off, -Math.max(0.001, ease((off - 0.2) / 0.6))] }); } else outside({ busy: 0.2 });
  put("skull", { g: 0.5 * since(st, 0.62, 1.8) }); return shot(MIX([0.004, 1.648, -0.012], [0, 1.617, 0.004], k), MIX([0.3], [0.36], k)[0], 122 - 24 * k + drift(st, 8), 46 - 36 * k, { fog: 0.3, wide: 0.17 + 0.035 * k });
};
const ridge = (dt, st) => {
  outside({ busy: 0.15 }); const b = since(st, 0.46, 0.9); put("motor", { glow: 0.72 * ease(st.k / 0.06) * (1 - 0.75 * b), dye: "#ffc27a", only: 1 }); groove(b * 1.05, DYE.touch, 1.2);
  return shot([0.034, 1.662, -0.006], 0.17, 98 + drift(st, 8), 30, { fog: 0.3 });
};
/** Two halves from above, then from behind, each with the half of the body it mostly controls. */
const halves = (dt, st) => {
  outside({ busy: 0.2 }); const k = since(st, 0.27, 2.2), L = since(st, 0.03, 0.6);
  put("cortex", { glow: 0.62 * L, dye: "#ffb45c", only: 1 }); put("bones", { g: 0.42 * k }); put("cord", { s: k });
  put("armNerves legNerves trunkNerves", { s: k, half: -1, glow: 1.3 * since(st, 0.55, 0.8), dye: "#ffb45c" });
  return shot(MIX([0, 1.632, -0.012], [0, 1.4, -0.02], k), 0.34 * (0.9 / 0.34) ** k, 180 + sway(3), 62 - 54 * k, { fog: 0.3 - 0.2 * k, wide: 0.54 * k, fit: low(0.24 * (0.7 / 0.24) ** k) });
};
const lobe = (p, az, el) => (dt, st) => {
  outside({ busy: 0.25 }); const all = ["frontal", "parietal", "temporal", "occipital"], n = all.indexOf(p);
  all.forEach((q, i) => { if (i > n) return; const o = { glow: i === n ? 0.8 * (i ? 1 : since(st, 0.27, 0.7)) : 0.42, dye: COL[q] }; put(q, o); if (q === "frontal") put("motor", o); if (q === "parietal") put("sensory", o); }); if (n > 0) put("deep", { glow: n === 1 ? 0.8 : 0.42, dye: COL.parietal }); // A little of it shows through between the parietal folds.
  return shot(BRAIN, 0.335, az + drift(st, 8), el, WHOLE());
};
const plain = (az = 100, el = 12) => () => { outside({ busy: 0.35 }); return shot(BRAIN, 0.335, az + sway(6, 0.13), el, WHOLE()); };
/** What you see, as two halves of light in front of the face, and the way each goes: through both eyes, over to the other side, and to the back. */
const FIELD = []; for (let i = 0; i < 15; i++) for (let j = 0; j < 8; j++) { const a = ((3.5 + i * 3.7) * Math.PI) / 180; FIELD.push([0.118 * Math.sin(a), 1.585 + j * 0.0095, 0.012 + 0.118 * Math.cos(a), i, j]); }
const WAYS = [1, -1].map((eye) => [[0.066, 1.612, 0.11], [0.03 * eye, 1.596, 0.072], [0.016 * eye, 1.6, 0.03], [0.001, 1.606, 0.009], [-0.015, 1.611, -0.012], [-0.022, 1.614, -0.026], [-0.025, 1.618, -0.055], [-0.012, 1.622, -0.085]]);
const twice = (list, n = 4) => list.slice(1).flatMap((q, i) => Array.from({ length: n }, (_, j) => MIX(list[i], q, j / n))).concat([list.at(-1)]), ROADS = WAYS.map((x) => twice(x));
const sightRight = (dt, st) => {
  put("cortex", { s: 0, g: 0.13 }); put("cerebellum", { g: 0.14 }); put("stem", { g: 0.25 }); put("cn2", { s: 0.9, glow: 0.3, dye: "#6c5c9c" });
  const L = told(st, 0.18, 1), R = told(st, 0.42, 1), gone = told(st, 0.68, 0.9), seen = ease(st.since / 1.4);
  put("occipital", { s: 1, g: 0, glow: 0.9 * wave(2), dye: COL.occipital, half: -1 }); more(); put("lid-occipital", { s: 1, half: 1, glow: 0.5, dye: "#4c5670" });
  for (const [x, y, z, i, j] of FIELD) { const m = 0.5 + 0.2 * Math.sin(now.clock * 1.6 - i * 0.5 + j * 0.3); w.dots.add(x, y, z, 0.0095, VIOLET, 1.5 * seen * m * (1 - 0.93 * gone)); w.dots.add(-x, y, z, 0.0095, MIST, 1.1 * seen * m); }
  for (const way of ROADS) { stream(way, 26, VIOLET, L * (1 - gone), { pace: 0.26, size: 0.0052 }); stream(way.map(([x, y, z]) => [-x, y, z]), 20, MIST, 0.55 * R * (1 - 0.5 * gone), { pace: 0.26, size: 0.0045 }); }
  return shot([0, 1.61, 0.03], 0.42, 180 + sway(5), 30 - 6 * told(st, 0.1, 5), { fog: 0.25, wide: 0.222, fit: low(0.235) });
};

/* ---------- the two strips ---------- */
const strips = (m, s, o = {}) => (dt, st) => {
  outside({ busy: 0.15 }); const M = typeof m === "function" ? m(st) : m, S = typeof s === "function" ? s(st) : s;
  put("motor", { glow: 0.78 * M, dye: RED, only: 1 }); put("sensory", { glow: 0.78 * S, dye: BLUE, only: 1 });
  // Each strip carries on over the top, and a little way down the inner side.
  put("frontal", { glow: 0.78 * M, dye: RED, only: 1, spot: [0.006, 1.7, -0.029, 0.011] }); put("parietal", { glow: 0.78 * S, dye: BLUE, only: 1, spot: [0.006, 1.697, -0.047, 0.011] });
  o.also?.(st); const q = o.k?.(st); if (q !== undefined) { mark(part(MOVE, q, 1.02), DYE.down); mark(part(FEEL, q, 1.02), DYE.touch); }
  const e = o.el ?? 30; return shot([0, 1.638, -0.012], 0.31, 100 + sway(4, 0.25), typeof e === "function" ? e(st) : e, WHOLE());
};
/** Soft light along a stretch of both strips. */
const stretch = (a, b, much) => { if (much > 0.02) for (let i = 0; i <= 14; i++) { const k = a + ((b - a) * i) / 14, m = much * (0.8 + 0.2 * Math.sin(now.clock * 2.6 - i * 0.5)); w.dots.add(...part(MOVE, k, 1.045), 0.0085, DYE.down, 0.55 * m); w.dots.add(...part(FEEL, k, 1.045), 0.0085, DYE.touch, 0.55 * m); } };
/** How much of the map each part of the body gets. */
const PLACES = [["Leg", 0, 0.07], ["Trunk", 0.12, 0.17], ["Arm", 0.22, 0.3], ["Hand", 0.36, 0.62], ["Face", 0.7, 0.96]];
const room = (dt, st) => {
  const all = told(st, 0.62, 1), big = Math.max(told(st, 0, 0.8) * (1 - told(st, 0.38, 0.6)), all), small = Math.max(told(st, 0.38, 0.6), all);
  PLACES.forEach(([, a, b], i) => stretch(a, b, 0.62 * (i > 2 ? 0.25 + 0.75 * big : small))); return strips(0.5, 0.5, { el: 34 - 8 * told(st, 0, 7) })(dt, st);
};
const along = (st) => LEG + (HAND - LEG) * since(st, 0.02, 1.1) + (FACE - HAND) * since(st, 0.5, 1.2);
const spread = (k, name, at, when, out, flip = 1) => [() => part(MOVE, k, 1.02), name, flip, when, out];

/* ---------- small areas ---------- */
const FRONT = [0.03, 1.643, 0.066, 0.032];
const spot = (part, name, dye, az, el = 8, o = {}) => (dt, st) => { outside({ busy: 0.15 }); const to = o.where ?? SPOTS[name]; put(part, { glow: wave(3), dye, spot: o.was ? MIX(o.was, to, since(st, 0, 1.3)) : to, only: o.only ?? 1 }); return shot(o.at ?? [0, 1.634, -0.012], 0.31, az + drift(st, 7), el, WHOLE()); };
/** Both areas for language, each lit as much as it's told. */
const both = (b, w1, o = {}) => (dt, st) => { const [B, W] = [b, w1].map((f) => (typeof f === "function" ? f(st) : f)); outside({ busy: 0.1 }); put("frontal", { glow: 1.05 * B * wave(2), dye: GOLD, spot: SPOTS.broca, only: 1 }); put("temporal parietal", { glow: 1.05 * W * wave(2), dye: COL.temporal, spot: SPOTS.wernicke, only: 1 }); return shot(BRAIN, 0.31, (o.az ?? 88) + (st.b.ask ? sway(4) : drift(st, 6)), 8, WHOLE()); };
/** Which area is which, by what comes out of the mouth: a few words that stop and start, or plenty of them. */
const babble = (dt, st) => {
  const k = told(st, 0.33, 0.8), B = 1 - 0.85 * k, W = Math.max(0.55 * (1 - told(st, 0, 0.5)), k), halt = Math.max(0, Math.sin(now.clock * 5.1) * Math.sin(now.clock * 2.3)) ** 0.5;
  outside({ busy: 0.1 }); put("skull", { g: 0.42 }); put("frontal", { glow: 1.1 * B * (0.45 + 0.55 * halt), dye: GOLD, spot: SPOTS.broca, only: 1 }); put("temporal parietal", { glow: 1.1 * W * wave(2), dye: COL.temporal, spot: SPOTS.wernicke, only: 1 });
  const say = (n, pace, much, dye, gap) => { if (much > 0.01) for (let i = 0; i < n; i++) { const t = now.clock * pace + i / n, f = t % 1, id = Math.floor(t) * 7 + i * 3; if (gap && id % 5 > 1) continue; const a = Math.sin(id * 12.9) * 0.5; w.over.add(0.012, 1.545 + f * 0.05 * a + 0.004 * Math.sin(f * 9 + id), 0.096 + 0.075 * f, 0.007 + 0.005 * f, dye, much * Math.min(1, f * 8, (1 - f) * 2.5)); } };
  say(9, 0.34, 0.8 * told(st, 0, 0.4) * (1 - k), DYE.gold, 1); say(26, 0.5, 0.75 * k, hex(COL.temporal));
  return shot([0, 1.612, 0.028], 0.4, 84 + sway(4) - 4 * told(st, 0.1, 6), 5, { fog: 0.25, wide: 0.262, fit: low(0.24) });
};
/** What hangs over the groove is lifted off the left side, which leaves the top of the temporal lobe bare. */
const hearing = (dt, st) => {
  more(); const k = since(st, 0.5, 1.9), gone = ease((k - 0.3) / 0.6), over = ["frontal", "parietal", "motor", "sensory"]; outside({ busy: 0.1 });
  if (k > 0) {
    if (!st.lid) for (const n of [...over.map((q) => "lid-" + q), "top"]) w.parts[n].now.s = st.lid = 1, w.parts[n].now.glow = n === "top" ? 1 : 0;
    put(over.join(" ") + " deep", { half: -1 }); put(over.map((n) => "lid-" + n).join(" "), { s: gone < 1 ? 1 : 0, half: 1, away: [0.006 * k, 0.07 * k, 0, -Math.max(0.001, gone)] }); put("callosum thalamus", { s: 1 }); put("temporal", { half: -1 }); put("top", { s: 1 });
  }
  const lit = { glow: (1.05 + 0.25 * k) * wave(3), dye: COL.temporal, spot: MIX(SPOTS.hearing, [0.046, 1.638, -0.014, 0.015], k) }; put(k > 0 ? "top" : "temporal", { ...lit, only: 1 });
  return shot(MIX([0, 1.634, -0.012], [0.02, 1.628, -0.014], k), 0.31, 96 + drift(st, 7), 10 + 34 * k, { fog: 0.3, wide: MIX([0.19], [0.165], k)[0], fit: low(MIX([0.205], [0.19], k)[0]) });
};

/* ---------- the middle ---------- */
/** k: how far the right half has gone. */
const parting = (k) => {
  if (k >= 1) { halved(); return; } const away = [-0.11 * k, 0.012 * k, -0.02 * k, Math.max(0.01, ease((k - 0.3) / 0.6))];
  put("cortex cerebellum", { s: 1, away }); put("callosum", { s: 1, half: 1 }); put("stem thalamus hypothalamus pituitary", { s: 1 });
};
const MIDDLE = [0.004, 1.628, -0.01];
const takeOff = (dt, st) => { const k = since(st, 0.04, 2.3); parting(k); return shot(MIX([-0.01, 1.632, -0.012], MIDDLE, since(st, 0.1, 2.4)), 0.37 - 0.07 * k, 190 + 72 * since(st, 0.22, 2.4) + drift(st, 10), 16 - 10 * k, { fog: 0.3, wide: 0.19 }); };
const inner = (p, dye, o = {}) => (dt, st) => { halved(); if (p) put(p, { s: 1, glow: (o.glow ?? 0.78) * wave(2), dye }); return shot(o.at ?? MIDDLE, o.d ?? 0.25, (o.az ?? 266) + drift(st, 7), o.el ?? 6, { fog: 0.3, wide: o.wide, fit: low(o.room ?? (o.wide && 0.18)) }); };
/** With the folded layer turned to glass, to see what's buried in it. */
const buried = (p, dye, o = {}) => (dt, st) => { put("cortex", { g: 0.13, half: 1 }); put("cerebellum", { g: 0.3, half: 1 }); put("stem", { g: 0.55 }); put("callosum", { g: 0.5, half: 1 }); put("thalamus", { g: 0.7, half: 1 }); o.also?.(st); put(p, { s: 1, half: 1, glow: (o.glow?.(st) ?? 0.85) * wave(2), dye, ...(o.spot && { spot: o.spot }) }); return shot(o.at ?? [0.016, 1.625, -0.004], o.d ?? 0.2, (o.az ?? 292) + sway(6), o.el ?? 8, { fog: 0.3 }); };

/** The cells in the midbrain send dopamine up to the basal ganglia. Then they're lost. */
const SUPPLY = twice([[0.006, 1.6, -0.007], [0.01, 1.606, -0.003], [0.014, 1.613, 0.002], [0.018, 1.622, 0.005], [0.021, 1.63, 0.006], [0.021, 1.638, 0.007]]);
const dopamine = (dt, st) => {
  const lost = told(st, 0.72, 1.8), on = told(st, 0.3, 1); stream(SUPPLY, 16, DYE.gold, 0.9 * on * (1 - lost), { top: 1, pace: 0.42, loose: 0.0016, size: 0.0062 });
  return buried("ganglia", "#b98cff", { glow: (s) => 0.9 - 0.6 * told(s, 0.74, 1.8), at: [0.014, 1.62, -0.004], also: () => put("midbrain", { s: 1, g: 0, half: 1, glow: 0.75 * on * (1 - 0.9 * lost), dye: "#ffc46a" }) })(dt, st);
};

/* ---------- underneath ---------- */
const little = (dt, st) => { outside({ busy: 0.1 }); const n = st.b.ask ? 0 : st.b.rough ? 0.55 + 0.35 * Math.sin(now.clock * 9) * Math.sin(now.clock * 5.3 + 1) : wave(2); put("cerebellum", { glow: 0.8 * n, dye: "#ffb45c", busy: 0.5 }); return shot([0, 1.61, -0.025], 0.28, 168 + sway(7, 0.18), -6, { fog: 0.3, wide: 0.16, fit: low(0.19) }); };
/** The left half of the cerebrum works the right side of the body, and so does the right half of the cerebellum. */
const ownSide = (dt, st) => {
  const big = told(st, 0, 0.7) * (1 - told(st, 0.24, 0.7)), own = 1 - big; outside(); put("cortex", { s: big > 0.02 ? 1 : 0, g: 0.16 * own, busy: 0, glow: 0.85 * big * wave(2), dye: "#ff8a4c", half: big > 0.02 ? 1 : 0 }); put("cord", { s: 1 }); put("bones", { g: 0.42 });
  put("cerebellum", { glow: 0.95 * own * wave(2), dye: "#ffc25c", only: -1 }); put("armNerves legNerves trunkNerves", { s: 1, glow: 1.15 * wave(2), dye: big > 0.5 ? "#ff9a5c" : "#ffc25c", half: -1 });
  return shot([0, 1.4, -0.02], 0.85, 180 + sway(4), 4, { fog: 0.1, wide: 0.54 - 0.03 * told(st, 0.1, 5), fit: low(0.7) });
};
const stem = (p, at = 1.58) => (dt, st) => {
  put("cerebellum", { s: 0, g: 0.16 }); put("thalamus", { g: 0.35 }); put("cord", { g: p ? 0.5 : 0.9 });
  if (!p) { put("stem", { g: 0.9 }); thread("left right", 0.9, { fire: 0.4 }); thread("touch pain", 1); thread("cordDown", 0.9); } else { put("stem", { s: 1 }); put(p, { glow: 0.85 * wave(2), dye: "#ff9a4c" }); }
  return shot([0, p ? at : 1.582, -0.01], p ? 0.16 : 0.19, (p ? 74 : 62) + drift(st, 10), 3, { fog: 0.4 });
};

/* ---------- the cranial nerves ---------- */
const NUM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
/** Where each is easiest to pick out from underneath, and where its name goes once you're beside it. */
const UNDER = [[0.004, 1.603, 0.05], [0.012, 1.608, 0.022], [0.012, 1.606, 0.012], [0.017, 1.6, -0.006], [0.02, 1.592, 0.006], [0.0045, 1.576, -0.002], [0.016, 1.58, -0.006], [0.02, 1.582, -0.008], [0.014, 1.569, -0.019], [0.018, 1.566, -0.017], [0.012, 1.556, -0.022], [0.008, 1.566, -0.01]];
/** All of them from underneath, lit one after another from the front. at(st): how many so far. */
const roll = (at) => (dt, st) => { const n = at(st); outside({ busy: 0 }); if (!st.sc.under) { const k = since(st, 0.02, 1.3); put("cortex cerebellum", { s: k }); if (k === 1) st.sc.under = 1; } for (let i = 1; i <= 12; i++) put("cn" + i, { s: i <= n ? 1 : 0, half: 1, glow: i === Math.ceil(n) ? 1.3 : 0.55, dye: GOLD }); return shot([0.004, 1.592, -0.002], 0.27, 24 + sway(5), -52, { fog: 0.3, wide: 0.15, fit: low(0.21) }); };
/** All twelve pairs again, quietly, and each pair lit as its word is said. */
const recall = (dt, st) => {
  const n = said(st); put("cortex", { g: 0.15 }); put("cerebellum", { g: 0.2 }); put("stem", { s: 1 });
  // The words come quicker than things usually light up, so each pair is lit at once.
  for (let i = 1; i <= 12; i++) { const p = w.parts["cn" + i], me = i === n; if (me && st.pair !== n) { st.pair = n; p.now.s = p.now.glow = 1; } if (!me && p.now.glow > 0.02) p.now.s = p.now.glow *= Math.exp(-dt * 9); put("cn" + i, { s: me ? 1 : 0, g: me ? 0 : 0.28, glow: me ? 1.35 : 0, dye: GOLD }); }
  if (n === 5) { more(); w.parts.jawNerve.now.s = 1; put("jawNerve", { s: 1, glow: 1.3, dye: GOLD }); }
  return shot([0, 1.596, 0.002], 0.27, 14 + sway(4), -50, { fog: 0.3, wide: 0.17, fit: low(0.2) });
};
const NAMES = ["Olfactory", "Optic", "Oculomotor", "Trochlear", "Trigeminal", "Abducens", "Facial", "Vestibulocochlear", "Glossopharyngeal", "Vagus", "Accessory", "Hypoglossal"];
const count = (st) => clamp((st.k - 0.1) / 0.8) * 12, ohs = [0.29, 0.34, 0.39, 0.45, 0.5, 0.56, 0.6, 0.65, 0.7, 0.74, 0.82, 0.88], said = (st) => ohs.filter((k) => st.k >= k).length;
const numerals = (at) => NUM.map((n, i) => [UNDER[i], n, 0, (st) => { const k = at(st); return k > i && k <= i + 1; }]);
/** One or two of them from the side, in the skull. which(st) says which. */
const nerve = (which, o = {}) => (dt, st) => {
  const k = o.far ? since(st, o.far, 2.4) : 0; put("skull", { g: 0.4 }); put("stem", { s: 1 }); if (o.body) { put("spine skeleton", { g: 0.36 }); put("cord", { s: 1 }); }
  which(st).split(" ").filter(Boolean).forEach((n, i) => put(n, { s: 1, half: 1, glow: 1.15, dye: GOLD })); o.also?.(st);
  return shot(o.to ? MIX(o.at, o.to, k) : o.at ?? [0, 1.606, -0.002], o.to ? o.d * (o.D / o.d) ** k : o.d ?? 0.29, (o.az ?? 62) + drift(st, 8), o.el ?? -6, { fog: 0.2, wide: o.d ? undefined : 0.215, fit: low(o.tall ? MIX([0.29], [o.tall], k)[0] : o.d ? undefined : 0.24) });
};
/** The muscles of the face, by how much each half of it is lit: above the eye and round it, and below. */
const face = (brow, smile, show = 1) => { more(); put("brow", { g: 0.75 * show, half: 1, glow: 0.75 * brow, dye: "#ff6a4a" }); put("smile", { g: 0.75 * show, half: 1, glow: 0.75 * smile, dye: "#ff6a4a" }); };
/** Five: its three branches, and the muscles that close the jaw. Then seven, and the muscles of expression. */
const fiveSeven = (dt, st) => {
  more(); const five = st.k < 0.55, jaw = since(st, 0.34, 0.6) * (five ? 1 : 0); if (five) { put("jawNerve", { s: 1, half: 1, glow: 1.15, dye: GOLD }); put("chew", { g: 0.85 * jaw, half: 1, glow: 0.7 * jaw * wave(5), dye: "#ff6a4a" }); } else { const k = since(st, 0.74, 0.7); face(k * wave(4), k * wave(4), k); }
  return nerve((q) => (q.k < 0.55 ? "cn5" : "cn7"), { az: 62 })(dt, st);
};
/** The whole facial nerve and its muscles, then the part a stroke usually spares. */
const droop = (dt, st) => {
  const on = told(st, 0, 0.8), spare = told(st, 0.33, 0.7), call = told(st, 0.68, 0.7); if (st.answered) face(wave(3) * (0.35 + 0.65 * on), (0.35 + 0.65 * on) * wave(3) * (1 - 0.95 * spare + 0.95 * call), 0.5 + 0.5 * on);
  return nerve(() => (st.answered ? "cn7" : ""), { az: 62 - 10 * told(st, 0, 7) })(dt, st);
};
/** The left vagus, from the head to the belly, with signals wandering down it. */
const VAGUS = [[0.008, 1.571, -0.015], [0.0255, 1.55, -0.001], [0.025, 1.51, 0.0015], [0.0235, 1.47, 0.003], [0.0165, 1.43, -0.0015], [0.018, 1.4, -0.0025], [0.016, 1.37, 0.0015], [0.008, 1.35, -0.025], [0.002, 1.33, -0.0449], [0.009, 1.31, -0.042], [0.015, 1.29, -0.0355], [0.019, 1.27, -0.0285], [0.024, 1.25, -0.0148], [0.031, 1.23, 0.004]];
const wander = (k) => { if (k > 0) for (let i = 0; i < 7; i++) { const f = (now.clock * 0.13 + i / 7) % 1; w.over.add(...part(VAGUS, f), 0.02, DYE.gold, 0.8 * k * Math.min(1, f * 8, (1 - f) * 8)); } };

/* ---------- the fluid ---------- */
const FLOW = [[0.014, 1.643, -0.012], [0.012, 1.643, 0.006], [0.0045, 1.634, 0.013], [0.0005, 1.624, 0.004], [0, 1.618, -0.011], [0, 1.608, -0.0155], [0, 1.598, -0.0185], [0, 1.585, -0.0265], [0, 1.57, -0.0335]];
let skin = null;
/** Fluid: from the ventricles, and then all round the brain and cord. */
const csf = (k) => {
  if (k <= 0) return; for (let i = 0; i < 46; i++) { const f = (now.clock * 0.085 + i / 46) % 1, a = i * 2.4; const p = part(FLOW, f); p[0] = (i % 2 ? -1 : 1) * p[0] + 0.0009 * Math.cos(a); w.over.n < 40 && w.over.add(p[0], p[1] + 0.0009 * Math.sin(a), p[2], 0.0048, DYE.touch, 0.8 * k * Math.min(1, f * 7, (1 - f) * 7)); }
  if (!skin) { skin = []; for (const n of ["frontal", "parietal", "temporal", "occipital", "cerebellum"]) { const g = w.parts[n].solid.geometry, p = g.getAttribute("position"), f = g.getAttribute("aFold"), q = g.getAttribute("normal"); for (let i = 0; i < p.count; i += n === "cerebellum" ? 17 : 23) if (f.getX(i) > 0.93) skin.push([p.getX(i) + q.getX(i) * 0.004, p.getY(i) + q.getY(i) * 0.004, p.getZ(i) + q.getZ(i) * 0.004]); } const c = w.parts.cord.solid.geometry, p = c.getAttribute("position"); for (let i = 0; i < p.count; i += 9) if (p.getY(i) > 1.4) skin.push([p.getX(i) * 1.35, p.getY(i), p.getZ(i)]); }
  const m = ease((k - 0.45) / 0.55); skin.forEach((p, i) => { const t = now.clock * 0.5 + i * 1.7; w.dots.add(p[0] + 0.0012 * Math.sin(t), p[1] + 0.0016 * Math.cos(t * 0.8), p[2] + 0.0012 * Math.cos(t), 0.0062, DYE.touch, 0.5 * m * (0.55 + 0.45 * Math.sin(t * 1.3))); });
};
const hollow = (flow) => (dt, st) => { put("cortex", { g: 0.14 }); put("cerebellum", { g: 0.2 }); put("stem", { g: 0.5 }); put("cord", { g: 0.8 }); put("ventricles", { s: flow ? 0.35 : 1, g: flow ? 0.8 : 0, glow: 0.7 * wave(2), dye: "#6fe0ee" }); const k = flow ? since(st, 0.02, 1) * (0.45 + 0.55 * since(st, 0.5, 1.4)) : 0; csf(k); return shot([0, 1.612, -0.012], 0.27 + 0.03 * k, 66 + drift(st, 22) + (flow ? 18 : 0), 9, { fog: 0.3, wide: 0.17, fit: low(0.22) }); };
/** The left edge of the head, cut across and seen from above. */
const EDGE = [0.053, TOP, -0.022];
const layers = (dt, st) => { const h = (a, b) => 0.85 * (on(a, b)(st) ? wave(3) : st.k >= a ? 0.45 : 0); wrapped({ cutDura: [h(0.45, 0.545), "#ffc46a"], cutWeb: [h(0.545, 0.635), "#c79bff"], cutPia: [h(0.635, 9), "#ff7f9a"] }); const k = since(st, 0.2, 2.6); return shot(MIX([0, TOP - 0.01, -0.01], EDGE, k), 0.36 * (0.07 / 0.36) ** k, 180 + sway(2), 78, { fog: 0.5, close: 0.012 }); };
const sliced = () => { wrapped(); return shot([0, TOP - 0.012, -0.008], 0.34, 180 + sway(4), 80, { fog: 0.3, wide: 0.19 }); };
const between = (dt, st) => { const k = told(st, 0.36, 0.7); wrapped({ cutFluid: [0.9 * wave(2) * (1 - 0.4 * k), "#4aa2ff"], cutPia: [0.9 * k * wave(3), "#ff7f9a"] }); return shot(MIX(EDGE, [0.0515, TOP, -0.021], k), 0.07 - 0.014 * told(st, 0.1, 6), 180 + sway(2), 78, { fog: 0.5, close: 0.012 }); };

/* ---------- the arteries ---------- */
const MAP = 0.7, TURNS = [[70, 74], [74, 62], [62, -64], [-64, -104]];
/** One shot over four lines: the left side, then round the front to its inner side, and on a little to the back. */
const vessels = (dt, st) => {
  const n = st.b.art, sc = st.sc; sc.az ??= TURNS[n][0]; st.az ??= sc.az; const secs = [7, 6, 2.5, 1.9][n]; sc.az = st.az + (TURNS[n][1] - st.az) * (n < 2 ? 1 - Math.exp(-st.age / secs * 2) : ease(st.age / secs)) - (n > 1 ? 0.9 * Math.max(0, st.age - secs) : 0);
  const k = n > 2 ? 1 : n === 2 ? since(st, 0.04, 1.5) : 0; if (k) parting(k); else outside({ busy: 0 }); put("cortex", { map: MAP }); put("callosum thalamus stem", { busy: 0 });
  const y = n === 2 ? since(st, 0.2, 1.2) : 0; if (y) put("frontal motor sensory deep", { glow: 0.5 * y, dye: "#ffd23a", only: 1, spot: [0, 1.665, 0.02, 0.06] }); if (n === 3) put("occipital", { glow: 0.55 * since(st, 0, 0.6) * wave(2), dye: "#4a86ff", only: 1 });
  return shot(MIX(BRAIN, MIDDLE, k), 0.335, sc.az, 12 - 2 * k, { ...WHOLE(), fit: low(0.225) });
};
const firstBlood = (dt, st) => dip(dt, st, st.slice ??= (w.parts.cutBone?.now.s ?? 0) > 0.5 && between, vessels);
const ABOVE = () => shot(BRAIN, 0.335, 194 + sway(4), 40, WHOLE());
/** The leg's place on the strip, then the artery that feeds it, then the leg it moves. */
const legs = (dt, st) => {
  const inn = told(st, 0.3, 2), out = told(st, 0.66, 2.4); if (!st.a1 && inn > 0) { st.a1 = 1; } const a = Math.max(0.001, inn);
  if (out > 0.02) { outside({ busy: 0 }); put("cortex", { glow: 0, half: 0 }); put("motor", { glow: 0.9, dye: RED, only: 1 }); put("bones", { g: 0.4 }); put("cord", { s: 1 }); thread("wireDownR", out, { fire: 1 }); }
  else { if (inn < 0.02) outside({ busy: 0 }); else parting(a); put("motor", { glow: 0.75 * ease(st.since / 0.8) * (1 - 0.6 * inn), dye: RED, only: 1 }); put("cortex", { map: MAP * ease((inn - 0.3) / 0.5) }); mark(part(MOVE, LEG, 1.02), DYE.down, 0.8 * ease(st.since / 0.8)); if (inn > 0.5) put("frontal deep", { glow: 0.5 * ease((inn - 0.5) * 2), dye: "#ffd23a", only: 1, spot: [0, 1.665, 0.02, 0.06] }); }
  const az = MIX([194], [268], inn)[0] - 88 * out; return shot(MIX(MIX(BRAIN, MIDDLE, inn), [0, 0.89, -0.02], out), 0.335 * (2.35 / 0.335) ** out, az + sway(2), 40 - 32 * inn - 4 * out, { fog: 0.3 - 0.25 * out, wide: 0.19 * (1 - out), fit: out > 0 ? MIX([tall() ? 0.24 : 0.225], [1.92], out)[0] : low(0.225) });
};

/* ---------- find it yourself ---------- */
const find = (dt, st) => { const h = st.mode === "half"; if (h) halved({ stem: 0 }); else outside({ busy: 0.3 }); if (st.show) put(st.show, { s: 1, glow: 0.85, dye: "#7fdca4" }); if (st.miss) put(st.miss, { glow: 0.7, dye: "#ff6a5c" }); return shot(h ? [0.004, 1.618, -0.01] : BRAIN, h ? 0.27 : 0.33, h ? 270 : 105, 8, { fog: 0.3, wide: 0.19 }); };

/** On a wide screen there's less room above the brain, so the names there sit closer to it. */
const nearer = (x) => { for (const s of x.scenes) for (const b of s.beats) for (const t of b.tags ?? []) { const p = t[4]; if (Array.isArray(p) && p[1] > 1.7) t[4] = () => (tall() ? p : [p[0], 1.7 + (p[1] - 1.7) * 0.5, p[2]]); } return x; };

export default nearer({
  id: "brain", name: "A tour of the brain",
  scenes: [
    { id: "folds", name: "All folded up", beats: [
      { say: "This is the **cerebrum**, the biggest part of your brain.", see: cerebrum },
      { say: "Its outer layer, the **cortex|cerebral-cortex**, is only 2 to 5 millimetres thick. Folding lets a big sheet of it fit inside a small skull.", see: packed, move: 2.6 },
      { say: "A ridge is called a gyrus. A groove is called a sulcus.", see: ridge, tags: [[part(MOVE, 0.55, 1.01), "Gyrus", 1], [part(SULCUS, 0.45, 1.01), "Sulcus", 0, on(0.5)]] },
      { say: "There are two halves, and each one mostly controls the opposite side of your body.", see: halves, tags: [[[0.035, 1.69, 0], "Left half", 1, on(0.06, 0.27)], [[-0.035, 1.69, 0], "Right half", 0, on(0.06, 0.27)], [[0.06, 1.66, -0.02], "Left half", 1, on(0.55)], [[-0.17, 1.425, -0.03], "Right side", 0, on(0.62)]] },
    ] },
    { id: "lobes", name: "Four lobes", beats: [
      { say: "Each half has four lobes. At the front, the **frontal lobe** is for movement, planning, decisions and personality.", see: lobe("frontal", 66, 12), move: 2.4, tags: [[[0.045, 1.668, 0.045], "Frontal", 0, on(0.3), [0, 1.728, 0.078]]] },
      { say: "Behind it, the **parietal lobe** is for touch, and for knowing where your body is.", see: lobe("parietal", 104, 26), tags: [[[0.055, 1.672, -0.05], "Parietal", 0, null, [0, 1.737, -0.05]]] },
      { say: "At the side, the **temporal lobe** is for hearing, understanding language, and memory.", see: lobe("temporal", 86, 2), tags: [[[0.064, 1.61, 0], "Temporal", 0, null, [0.05, 1.568, 0.062]]] },
      { say: "And at the very back, the **occipital lobe** is for sight.", see: lobe("occipital", 138, 8), tags: [[[0.03, 1.625, -0.088], "Occipital", 0, null, [0, 1.722, -0.06]]] },
      { ask: { q: "Someone has lost the whole left half of their view, in both eyes, though the eyes are healthy. Which lobe would you check first?", a: ["Temporal", "Parietal", "Occipital"], right: 2, why: "It processes vision, and each side deals with the opposite half of what you see. So here it’s the lobe on the right." }, see: reveal(plain(100), sightRight), tags: [[[0.06, 1.652, 0.114], "Left half of view", 0, during(0.1), [0.085, 1.682, 0.114]], [[-0.025, 1.628, -0.09], "Right occipital"]] },
    ] },
    { id: "strips", name: "A map of you", beats: [
      { say: "Look closer at this groove, the **central sulcus**. There’s a strip of brain on either side of it.", see: strips((st) => 0.5 * since(st, 0.52, 0.8), (st) => 0.5 * since(st, 0.6, 0.8), { also: (st) => groove(since(st, 0.02, 1.6) * 1.05, DYE.gold, 1.3) }), tags: [[part(SULCUS, 0.62, 1.01), "Central sulcus", 0, on(0.15, 0.52), [0, 1.737, -0.02]]] },
      { say: "The strip in front sends orders to move. It’s the **primary motor cortex**.", see: strips(1, 0.12), tags: [[part(MOVE, 0.62, 1.01), "Motor", 1, null, [0, 1.728, 0.04]]] },
      { say: "The strip behind receives touch, pain and position. It’s the **primary somatosensory cortex**.", see: strips(0.12, 1), tags: [[part(FEEL, 0.55, 1.01), "Somatosensory", 0, null, [0, 1.737, -0.025]]] },
      { say: "Each strip is a map of the opposite side of your body. The leg is near the middle of your head.", see: strips(0.55, 0.55, { k: (st) => (st.k > 0.5 ? LEG : undefined), el: 52 }), tags: [spread(LEG, "Leg", 0, on(0.54))] },
      { say: "The hand is out to the side, and the face is lower still.", see: strips(0.55, 0.55, { k: along, el: (st) => 44 - 22 * since(st, 0.1, 2.6) }), tags: [spread(LEG, "Leg"), spread(HAND, "Hand", 0, on(0.3)), spread(FACE, "Face", 0, on(0.68))] },
      { ask: { q: "Why do the hands and face take up so much of the strip?", a: ["They’re the furthest from the brain", "They need the finest control", "They have the biggest muscles"], right: 1, why: "Room on the map goes with skill and sensitivity, and not with size. The map even has a name, the **homunculus**." }, see: room, tags: [spread(0.02, "Leg", 0, during(0.4), [0, 1.737, -0.012], 0), spread(0.145, "Trunk", 0, during(0.44), [0, 1.732, 0.022]), spread(0.26, "Arm", 0, during(0.66), [0, 1.713, 0.05]), spread(0.49, "Hand", 0, (st) => !during(0.38, 0.62)(st)), spread(0.83, "Face", 0, (st) => !during(0.38, 0.62)(st))] },
    ] },
    { id: "speech", name: "Two areas for language", beats: [
      { say: "Two areas deal with language, usually both on the left. **Broca’s area|broca-s-area** produces speech. After damage, speaking is slow and hard work.", see: both((st) => (st.k < 0.36 ? 0.7 * since(st, 0.06, 0.8) : 1), (st) => (st.k < 0.36 ? 0.7 * since(st, 0.12, 0.8) : 0), { az: 78 }), tags: [[[0.056, 1.631, 0.034], "Broca’s area", 0, on(0.4), [0.05, 1.568, 0.07]]] },
      { say: "**Wernicke’s area|wernicke-s-area** makes sense of words. After damage, speech flows easily but means little.", see: both(0, 1, { az: 94 }), tags: [[[0.062, 1.634, -0.045], "Wernicke’s area", 0, null, [0, 1.722, -0.045]]] },
      { ask: { q: "After a stroke, a man chats away fluently, but it makes no sense, and he doesn’t follow your questions. Which area is damaged?", a: ["Wernicke’s", "Broca’s"], right: 0, why: "Broca’s is broken speech. Wernicke’s is fluent speech, with plenty of words but little sense." }, see: reveal(plain(92, 8), babble, 2), tags: [[[0.062, 1.634, -0.045], "Wernicke’s", 1, (st) => told(st, 0, 0.1) === 0 || told(st, 0.33, 0.1) > 0], [[0.056, 1.631, 0.034], "Broca’s", 0, during(0, 0.42)]] },
    ] },
    { id: "areas", name: "Four more to know", beats: [
      { say: "The very front is the **prefrontal cortex**. It’s for planning, judgement and personality.", see: spot("frontal", "", "#ff9a5c", 42, 8, { where: FRONT, only: 0 }), tags: [[[0.03, 1.652, 0.068], "Prefrontal", 0, null, [0, 1.725, 0.07]]] },
      { say: "The **premotor cortex** prepares movements, just in front of the motor strip.", see: spot("frontal", "premotor", "#ffd27a", 80, 25, { was: FRONT, where: [0.046, 1.669, 0.024, 0.0165] }), tags: [[[0.048, 1.668, 0.024], "Premotor", 0, null, [0, 1.735, 0.05]]] },
      { say: "Sound arrives here first, in the **auditory cortex|primary-auditory-cortex**. Most of it is hidden inside the groove above the temporal lobe.", see: hearing, tags: [[[0.062, 1.632, -0.013], "Auditory", 0, on(0, 0.52), [0.05, 1.566, 0.062]], [[0.05, 1.637, -0.008], "Auditory", 0, on(0.62), [0.05, 1.588, 0.044]]] },
      { say: "And sight arrives right at the back, in the **visual cortex|primary-visual-cortex**.", see: spot("occipital", "sight", "#c79bff", 162, 8, { only: 0 }), tags: [[[0.01, 1.622, -0.096], "Visual", 1, null, [0.03, 1.722, -0.05]]] },
    ] },
    { id: "inside", name: "Take off one half", beats: [
      { say: "Now take the right half away. You’re looking at the inner side of the left.", see: takeOff, move: 1.2 },
      { say: "This thick band is the **corpus callosum**. It links the two halves, so that they can share what they know.", see: inner("callosum", "#ffe0b0", { room: 0.2 }), tags: [[[0, 1.648, -0.018], "Corpus callosum", 0, null, [0, 1.709, -0.03]]] },
      { say: "The **thalamus** is the relay station. Almost all feeling, sight and sound stops here on its way to the cortex. Smell doesn’t.", see: inner("thalamus", "#4aa2ff", { d: 0.2, at: [0.004, 1.627, -0.008] }), tags: [[[0, 1.627, -0.01], "Thalamus", 0, null, [0, 1.586, 0.018]]] },
      { say: "Just below it, the small **hypothalamus** runs your temperature, hunger and hormones.", see: inner("hypothalamus", "#ffd24a", { glow: 1.15, d: 0.13, at: [0.004, 1.622, 0.002] }), tags: [[[0, 1.616, 0.01], "Hypothalamus"]] },
      { say: "The **basal ganglia** help you start and control movement.", see: buried("ganglia", "#b98cff"), tags: [[[0.02, 1.643, 0.006], "Basal ganglia"]] },
      { say: "And the hippocampus, tucked into the temporal lobe, helps with memory.", see: buried("hippo", "#ffb35c", { az: 322, el: 4, also: () => { more(); put("fornix", { g: 0.35, half: 1 }); put("temporal", { g: 0.45 }); put("stem thalamus", { g: 0.25 }); } }), tags: [[[0.03, 1.606, -0.008], "Hippocampus"]] },
      { ask: { q: "Someone is slow to start moving, stiff, and has a tremor at rest. Which deep part is short of dopamine?", a: ["The thalamus", "The hypothalamus", "The basal ganglia"], right: 2, why: "That’s Parkinson’s disease. The cells that make the dopamine are nearby, in the midbrain, and they’re the ones that are lost." }, see: reveal(inner(null, null, { wide: 0.19, at: [0.004, 1.617, -0.01] }), dopamine, 2), tags: [[[0.02, 1.643, 0.006], "Basal ganglia"], [[0.004, 1.602, -0.006], "Midbrain", 1, during(0.31)]] },
    ] },
    { id: "cerebellum", name: "The coordinator", beats: [
      { say: "Tucked underneath, at the back, is the **cerebellum**. It makes movement smooth, keeps you balanced, and helps you learn new skills.", see: little, move: 2.6, tags: [[[0.03, 1.585, -0.068], "Cerebellum", 1]] },
      { say: "Damage doesn’t make someone weak so much as clumsy. That’s called **ataxia**.", see: little, rough: 1 },
      { ask: { q: "Damage to the right side of the cerebellum makes which side of the body clumsy?", a: ["The left", "The right"], right: 1, why: "Unlike the cerebrum, the cerebellum looks after its own side. It’s a classic catch in exams." }, see: reveal(little, ownSide), tags: [[[0.045, 1.66, -0.03], "Left cerebrum", 1, during(0.02, 0.24)], [[-0.035, 1.585, -0.06], "Right cerebellum", 0, (st) => told(st, 0, 0.02) === 0 || during(0.26)(st)], [[-0.165, 1.415, -0.03], "Right side", 0, null, [-0.1, 1.51, -0.03]]] },
    ] },
    { id: "stem", name: "The brainstem", beats: [
      { say: "Almost every signal between your brain and body squeezes through here, the **brainstem**. It also keeps you breathing, and keeps you awake.", see: stem(), move: 2.8 },
      { say: "At the top, the **midbrain** helps control eye movements, and holds the cells that make dopamine.", see: stem("midbrain", 1.588), tags: [[[0.014, 1.609, 0], "Midbrain"]] },
      { say: "In the middle, the **pons** links the cerebrum with the cerebellum.", see: stem("pons", 1.583), tags: [[[0.018, 1.589, -0.004], "Pons"]] },
      { say: "At the bottom, the **medulla|medulla-oblongata** controls breathing, heart rate and blood pressure.", see: stem("medulla", 1.574), tags: [[[0.009, 1.56, -0.02], "Medulla"]] },
    ] },
    { id: "cranial", name: "Twelve pairs of nerves", beats: [
      { say: "Twelve pairs of nerves leave the brain directly: the cranial nerves, numbered from front to back.", see: roll(count), move: 2.6, tags: numerals(count) },
      { say: "I, the **olfactory|olfactory-nerve**, is for smell. II, the **optic|optic-nerve**, is for sight.", see: nerve((st) => (st.k < 0.48 ? "cn1" : "cn2"), {}), tags: [[[0.003, 1.606, 0.066], "I Olfactory", 0, on(0, 0.47), [0.003, 1.648, 0.062]], [[0.029, 1.594, 0.06], "II Optic", 1, on(0.5)]] },
      { say: "III, IV and VI move the eyes: the **oculomotor|oculomotor-nerve**, **trochlear|trochlear-nerve** and **abducens|abducens-nerve**.", see: nerve((st) => "cn3 cn4 cn6", { d: 0.175, at: [0.014, 1.593, 0.022] }), tags: [[[0.025, 1.58, 0.05], "III Oculomotor", 0, on(0.45)], [[0.028, 1.606, 0.052], "IV Trochlear", 0, on(0.64)], [[0.0085, 1.583, 0.0035], "VI Abducens", 0, on(0.8), [0, 1.548, 0.012]]] },
      { say: "V, the **trigeminal|trigeminal-nerve**, feels the face and works the jaw. VII, the **facial|facial-nerve**, moves its expressions.", see: fiveSeven, tags: [[[0.03, 1.617, 0.06], "V Trigeminal", 0, on(0, 0.54)], [[0.047, 1.512, 0.012], "VII Facial", 0, on(0.57)]] },
      { say: "VIII, the **vestibulocochlear|vestibulocochlear-nerve**, is for hearing and balance.", see: nerve(() => "cn8", { d: 0.085, az: 70, at: [0.012, 1.583, -0.02] }), tags: [[[0.021, 1.581, -0.01], "VIII Vestibulocochlear"]] },
      { say: "IX, the **glossopharyngeal|glossopharyngeal-nerve**, is for swallowing, and the back of the tongue. X, the **vagus|vagus-nerve**, wanders down to the heart, lungs and gut.", see: nerve((st) => (st.k < 0.49 ? "cn9" : "cn10"), { body: 1, far: 0.48, at: [0.01, 1.545, 0.01], to: [0.01, 1.36, 0], d: 0.25, D: 0.64, tall: 0.55, el: 0, also: (st) => { const k = since(st, 0.66, 1.4); more(); wander(since(st, 0.55, 1)); put("heart", { g: 0.75 * k }); put("lungs", { g: 0.5 * k }); } }), tags: [[[0.03, 1.528, 0.002], "IX Glossopharyngeal", 1, on(0, 0.48)], [[0.024, 1.49, 0.002], "X Vagus", 1, on(0.52)]] },
      { say: "XI, the **accessory|accessory-nerve**, shrugs the shoulders and turns the head. XII, the **hypoglossal|hypoglossal-nerve**, moves the tongue.", see: nerve((st) => (st.k < 0.56 ? "cn11" : "cn12"), { body: 1, far: 0.54, at: [0.01, 1.455, -0.045], to: [0.01, 1.56, 0.018], d: 0.42, D: 0.25, az: 96, el: 0 }), tags: [[[0.0395, 1.441, -0.064], "XI Accessory", 0, on(0, 0.54)], [[0.026, 1.535, 0.02], "XII Hypoglossal", 0, on(0.6)]] },
      { say: "To remember the order: Oh, Oh, Oh, To Touch And Feel Very Good Velvet, Ah, Heaven.", see: recall, tags: NAMES.map((n, i) => [UNDER[i], n, 0, (st) => said(st) === i + 1, [-0.024, 1.53, -0.03]]) },
      { ask: { q: "One side of someone’s face has drooped, and they can’t close that eye. Which nerve?", a: ["V, the trigeminal", "VII, the facial", "XII, the hypoglossal"], right: 1, why: "The facial nerve works the muscles of expression. A stroke often spares the forehead and closing the eye. Any new droop still needs 999." }, see: droop, tags: [[[0.047, 1.512, 0.012], "VII Facial"]] },
    ] },
    { id: "fluid", name: "Floating in fluid", beats: [
      { say: "The brain is hollow in places. These four linked spaces are the **ventricles|brain-ventricles**.", see: hollow(), tags: [[[0.03, 1.636, -0.02], "Two lateral", 0, on(0.48)], [[0, 1.622, 0.008], "Third", 1, on(0.62)], [[0, 1.58, -0.028], "Fourth", 0, on(0.74)]] },
      { say: "They make a clear fluid, **CSF|cerebrospinal-fluid**. It fills them, and cushions the whole brain and cord.", see: hollow(1) },
      { say: "Three wrappings surround the brain, the **meninges**. From the outside in they’re the dura, the arachnoid and the pia. The pia clings to the brain itself.", see: layers, move: 3, tags: [[[0.0553, TOP, -0.018], "Dura", 1, on(0.46)], [[0.0539, TOP, -0.034], "Arachnoid", 0, on(0.56)], [[0.0527, TOP, -0.0205], "Pia", 0, on(0.645)]] },
      { ask: { q: "Where would you find the fluid that surrounds the brain?", a: ["Between the skull and the dura", "Between the arachnoid and the pia", "Between the pia and the brain"], right: 1, why: "It’s the **subarachnoid space**. The pia clings to the brain, so there’s no room beneath it." }, see: reveal(sliced, between), tags: [[[0.0537, TOP, -0.0175], "Arachnoid", 1], [[0.05, TOP, -0.034], "Fluid"], [[0.0527, TOP, -0.0205], "Pia"]] },
    ] },
    { id: "blood", name: "Three arteries", beats: [
      { say: "Three arteries feed each half of the cerebrum, and a blockage can cause a stroke. The colours are a rough guide.", see: firstBlood, art: 0 },
      { say: "The **middle|middle-cerebral-artery** one, in red, feeds most of the outer side, with the hand and face areas. It’s the one most often blocked.", see: vessels, art: 1, tags: [[[0.066, 1.63, -0.02], "Middle", 0, on(0.02)], [part(MOVE, HAND, 1.02), "Hand", 0, on(0.42)], [part(MOVE, FACE, 1.02), "Face", 1, on(0.46)]] },
      { say: "The **anterior|anterior-cerebral-artery** one, in yellow, feeds the inner side of the front, with the leg area.", see: vessels, art: 2, tags: [[[0, 1.672, 0.02], "Anterior", 0, on(0.5), [0, 1.725, 0.03]], [[0, 1.69, -0.03], "Leg", 1, on(0.72), [0, 1.725, -0.04]]] },
      { say: "The **posterior|posterior-cerebral-artery** one, in blue, feeds the back, with the area for sight.", see: vessels, art: 3, tags: [[[0, 1.625, -0.085], "Posterior", 0, on(0.08), [0, 1.718, -0.08]]] },
      { ask: { q: "Someone wakes with a weak right leg. Their arm and face are nearly normal. Which artery?", a: ["Left anterior cerebral", "Left middle cerebral", "Right anterior cerebral"], right: 0, why: "The leg’s part of the strip is near the middle of the head, in the anterior artery’s patch. And it’s the left brain that moves the right leg." }, see: reveal(() => { outside({ busy: 0.3 }); return ABOVE(); }, legs, 1.6), tags: [[part(MOVE, LEG, 1.02), "Leg", 1, during(-1, 0.66)], [[0, 1.672, 0.03], "Left anterior", 0, during(0.42, 0.66), [0, 1.708, 0.022]], [[0.02, 1.68, 0], "Left brain", 1, during(0.82), [0.14, 1.66, 0]], [[-0.09, 0.55, -0.02], "Right leg", 0, during(0.9)]] },
    ] },
    { id: "find", name: "Find it yourself", beats: [
      { say: "Your turn. I’ll ask for a part, and you tap it. Drag to turn the brain.", find: [["Tap the lobe for sight.", "occipital"], ["Tap the strip that sends orders to move.", "motor"], ["Tap the part that makes movement smooth.", "cerebellum"], ["Tap the relay station for feeling.", "thalamus", "half"], ["Tap the band that links the two halves.", "callosum", "half"], ["Tap the part that controls breathing and heart rate.", "medulla", "half"]], see: find },
    ] },
  ],
});
