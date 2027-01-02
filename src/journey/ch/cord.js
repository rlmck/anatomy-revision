// Chapter 6: inside the spinal cord.
import { C, now, put, shot, tall, V, w } from "../stage.js";
import { DYE } from "../rides.js";
import { CUT } from "../bench.js";
import { inCord } from "../roads";
import { bed, MID, said, SIDES, slab, wave } from "../sets.js";
import { arm, aura, haze, heard, strike, ways, wireOn, posed, between, bigToe, cordTop, hexOf, lerp, mix3, needle, order, place, ramp, sleeve, slide, spread, T } from "../extras.js";
import * as sound from "../sound.js";

/** A name that's only there for part of a line. */
let K = 0; const timed = (p, name, flip, a = 0, b = 999) => [() => (K >= a && K < b ? (typeof p === "function" ? p() : p) : [0, -40, 0]), name, flip];
/** A name that comes when a word is said. */
let ST = null; const when = (p, name, flip, word, late = 0) => [() => (ST && said(ST, word) > late ? (typeof p === "function" ? p() : p) : [0, -40, 0]), name, flip];
const rot = (from, by, secs) => from + by * Math.sin((now.clock * 6.283) / secs);

/* ---------- how far down it goes ---------- */
const GOLD = "#ffcf6a", RED = "#ff5a3c";
/** One long shot down the back. b.at says which part of the way this line is. */
const down = (dt, st) => {
  K = st.k; ST = st; const at = st.b.at, a = at > 1 ? 1 : ramp(st.k, 0, 0.72), b = at < 2 ? 0 : at > 2 ? 1 : ramp(st.age, 0, 3.2), c = at < 3 ? 0 : at > 3 ? 1 : ramp(st.age, 0, 3), far = at > 3 ? ramp(st.age, 0, 2.6) : 0;
  put("spine", { g: 0.62 }); put("pelvis", { g: 0.5 }); put("stem", { s: 1 }); put("cortex cerebellum", { g: 0.25 }); if (at > 3) put("leg leftLeg", { g: 0.4 * far });
  put("cord", { s: 1, glow: 0.62 - 0.55 * b, dye: GOLD }); put("roots", { s: 1, glow: 0.95 * b * wave(c ? 5 : 2.4), dye: c > 0.5 ? RED : GOLD, spot: [0, 0.965, -0.04, 0.085] });
  if (b > 0.3) for (const n of ["L3", "L5", "S1"]) for (const m of [1, -1]) slide(n, (now.clock * 0.3 + n.charCodeAt(1) * 0.37 + (m > 0 ? 0 : 0.45)) % 1, 0.0028, c > 0.5 ? DYE.down : DYE.gold, m, (1 - 0.75 * c) * b);
  if (c) w.over.add(0, 0.998, -0.02, 0.055, hexOf(RED), 0.75 * c * (0.7 + 0.3 * Math.sin(now.clock * 5)));
  // Each sign, as it's said.
  if (at > 3) {
    const on = (word, k = 1) => k * ramp(said(st, word), -0.2, 0.6), beat = 0.9 + 0.1 * Math.sin(now.clock * 3), D = hexOf(RED); aura(SADDLE, 0.062, D, 0.5 * on("numbness") * beat);
    aura([[0, 0.868, 0.03], [0, 0.885, 0.022]], 0.075, hexOf("#ffb04a"), 0.85 * on("bladder") * beat); for (const m of [1, -1]) aura(LEGS.map(([x, y, z]) => [x * m, y, z]), 0.095, D, 0.5 * on("pain or") * beat);
  }
  const y = lerp(lerp(lerp(lerp(1.44, 1.085, a), 1.015, b), 0.985, c), 0.56, far), d = lerp(lerp(lerp(0.44, 0.3, a), 0.33, b), 0.4, c), az = rot(lerp(lerp(lerp(214, 200, a), 192, b), 188, c), 5, 24);
  const near = shot([0, y, -0.045], d, az, lerp(10, 3, a), { fog: 0.15 }); return far ? between(near, shot([0, 0.6, -0.03], 1.2, az, 3, { fog: 0.08, fit: 1.3 }), far) : near;
};
const LEGS = spread([[-0.088, 0.8, -0.01], [-0.082, 0.64, -0.01], [-0.076, 0.45, -0.03], [-0.085, 0.27, -0.04], [-0.082, 0.1, -0.03]], 12);
const SADDLE = [[0, 0.825, -0.05], [0.028, 0.832, -0.075], [-0.028, 0.832, -0.075], [0.05, 0.845, -0.09], [-0.05, 0.845, -0.09], [0.035, 0.8, -0.03], [-0.035, 0.8, -0.03]];
/** The lower back from outside, and then the needle going in, once it's answered. */
const puncture = (dt, st) => {
  const q = st.answered ? st.since : 0, open = ramp(q, 0.2, 1.4), slip = ramp(q, 1.4, 3.4); K = q;
  put("spine", { s: 1 - open, g: 0.7 * open }); put("pelvis", { s: 1 - open, g: 0.55 * open }); put("cord", { s: open, glow: 0.6 * open, dye: GOLD }); put("roots", { s: 1, glow: 0.35 * open, dye: GOLD });
  if (q) { needle(); place("needle", new T.Matrix4().compose(V(mix3([0, 1.007, -0.125], [0, 1.0235, -0.03], slip)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(0, 0.17, 1).normalize()), new T.Vector3(1.15, 1.15, 1))); place("hub", new T.Matrix4().copy(new T.Matrix4().compose(V(mix3([0, 1.007, -0.125], [0, 1.0235, -0.03], slip)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(0, 0.17, 1).normalize()), new T.Vector3(1, 1, 1)))); put("needle hub", { s: ramp(q, 0.9, 1.4) });
    // The fluid, all the way down past the end of the cord.
    for (let k = 0; k < 20; k++) haze(canal(1.17 - 0.25 * (k / 19)), 0.018, DYE.touch, 0.5 * ramp(q, 2.4, 3.6) * (0.85 + 0.15 * Math.sin(now.clock * 1.6 - k * 0.6))); }
  return shot([0, 1.035, lerp(-0.05, -0.07, ramp(q, 0.3, 3.4))], lerp(0.42, 0.31, ramp(q, 0.3, 3.4)), rot(lerp(222, 238, ramp(q, 0, 3)), 3, 20), 5, { fog: 0.15 });
};
const canal = (() => { const c = new T.CatmullRomCurve3([[0, 1.17, -0.052], [0, 1.12, -0.034], [0, 1.08, -0.026], [0, 1.03, -0.024], [0, 0.985, -0.031], [0, 0.955, -0.046], [0, 0.92, -0.074]].map(V)); return (y) => c.getPoint(Math.min(1, Math.max(0, (1.17 - y) / 0.25))).toArray(); })();

/* ---------- cut across ---------- */
const above = (o = {}) => slab({ d: 0.0345, el: 62, az: rot(180, 2.5, 22), ...o });
/** The rest of the cord, below the slice, fades away. */
const stump = () => put("cord", { cut: CUT - 0.0095 });
/** It comes down the spine, a blade goes through, the top lifts away, and it looks down on what's there. */
const cut = (dt, st) => {
  const a = st.sc.age, BLADE = 2.5, go = ramp(a, BLADE - 0.1, BLADE + 2.3), gone = a > BLADE; K = a;
  if (gone && !st.sc.cut) { st.sc.cut = 1; if (a < BLADE + 0.3) { sound.play("cut"); } }
  put("spine", { g: 0.6 * (1 - ramp(a, BLADE - 0.3, BLADE + 0.9)) }); put("roots", { s: gone ? 0 : 1 });
  if (gone) { bed(); stump(); if (a < BLADE + 0.4) for (const n of ["white", "greyCut", "nerveOut", "rootBack", "rootFront", "drg"]) w.parts[n].now.s = 1; cordTop(); place("cordTop", new T.Matrix4().makeTranslation(0, 0.07 * ramp(a, BLADE + 0.05, BLADE + 1.3), 0)); put("cordTop", { s: 1 - ramp(a, BLADE + 0.35, BLADE + 1.05) }); } else put("cord", { s: 1 });
  const x = (a - BLADE + 0.22) / 0.44; if (x > 0 && x < 1.6) for (let k = 0; k < 150; k++) { const u = k / 149, q = Math.exp(-(((u - x) / 0.13) ** 2)) + (u < x ? 0.5 * Math.exp(-(x - u) * 3) : 0); w.dots.add(0.05 - 0.1 * u, CUT, MID[2], 0.0034, DYE.white, 0.5 * q * (1 - ramp(x, 1, 1.6))); }
  const far = shot([0, CUT + 0.03 * (1 - ramp(a, 0, 2.2)) + 0.004, MID[2]], 0.12, 196 - 10 * ramp(a, 0, BLADE), 12, { fog: 0.8, tall: 1.6 });
  return between(far, above(), go);
};
/** The slice, with one thing lit. */
const slice = (lit, dye, more) => (dt, st) => { K = st.k; ST = st; bed(); stump(); if (lit) put(lit, { s: 1, glow: 0.78 * wave(), dye }); more?.(st); return above(); };
const Y = CUT + 0.0008, on = (a, b, y = Y) => inCord(y, a, b);
/** From 0 to 1 and back as something is turned on and off, over about a third of a second. */
const eased = (st, name, on) => { const all = (st.sc.eased ??= {}); return (all[name] = (all[name] ?? 0) + (on - (all[name] ?? 0)) * (1 - Math.exp(-now.dt * 8))); };
/** Something travelling along a line of points, with a tail. */
const run = (path, u, size, dye, k = 1) => { if (u <= 0 || u >= 1) return; const n = path.length - 1, at = (x) => { const q = Math.max(0, x) * n, i = Math.min(n - 1, Math.floor(q)); return mix3(path[i], path[i + 1], q - i); }, e = Math.min(1, u * 8, (1 - u) * 8) * k; w.over.add(...at(u), size, dye, 0.85 * e); for (let j = 1; j < 12; j++) if (u - j * 0.012 > 0) w.dots.add(...at(u - j * 0.012), size * 1.1 * (1 - j / 14), dye, 0.6 * e * (1 - j / 12)); };
/** The roots on each side: in from the nerve to the back horn, and out from the front horn to the nerve. m: -1 is the right. */
let paths; const bend = (a, m, b, n = 30) => Array.from({ length: n }, (_, i) => mix3(mix3(a, m, i / (n - 1)), mix3(m, b, i / (n - 1)), i / (n - 1))), sides = () => (paths ??= [-1, 1].map((m) => {
  const q = CUT - 0.0025, [px, , pz] = inCord(q, m, 0), W = Math.abs(px), { G, J } = m < 0 ? w.bench.R : w.bench.L, P = (a, b, dy) => inCord(q + dy, a * m, b), far = bend([m * W * 5.4, q - 0.007, pz + 0.002], [m * W * 4.2, q - 0.005, pz + 0.0012], J);
  const into = [...far, ...bend(J, [m * W * 3, q - 0.0032, pz - 0.0012], G).slice(1), ...bend(G, [m * W * 1.4, q - 0.0017, pz - W * 0.95], P(0.5, 0.82, -0.001)).slice(1), ...bend(P(0.5, 0.82, -0.001), on(m * 0.49, 0.78), on(m * 0.46, 0.58), 8).slice(1)];
  return { in: into, out: [...bend(on(m * 0.45, -0.5), on(m * 0.5, -0.8), P(0.55, -0.88, -0.001), 8), ...bend(P(0.55, -0.88, -0.001), [m * W * 1.6, q - 0.0018, pz + W * 0.75], J).slice(1), ...far.slice(0, -1).reverse()], G, J, W };
}));
const arrive = () => { for (const { in: p } of sides()) for (let k = 0; k < 2; k++) run(p.slice(62), (now.clock * 0.42 + k / 2) % 1, 0.0011, DYE.touch); };
const motors = (k = 1) => { for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.11 * Math.sqrt((i + 0.5) / 7), p = on(m * (0.45 + Math.cos(a) * r), -0.5 + Math.sin(a) * r * 1.3); w.over.add(...p, 0.00062 + 0.00012 * Math.sin(now.clock * 3 + i * 2), DYE.white, 0.75 * k); } };
const leave = () => { motors(); for (const { out: p } of sides()) for (let k = 0; k < 2; k++) run(p.slice(0, 34), (now.clock * 0.42 + k / 2) % 1, 0.0011, DYE.out); };

/* ---------- the roots ---------- */
/** Turns from the whole slice to look up along the roots on the right, and stays with them. b.lit: what's lit. */
const roots = (dt, st) => {
  const a = st.sc.age, { in: into, out, W } = sides()[0], show = st.b.lit, c = now.clock, both = show === "back" ? ramp(said(st, "The back"), -0.3, 0.4) : 1; K = st.k; ST = st;
  bed(); stump(); const lit = show === "back" ? ["rootBack drg", C.touch] : show === "front" ? ["rootFront", C.out] : show === "nerve" ? ["nerveOut", GOLD] : show === "dave" ? (st.k < 0.42 ? null : st.k < 0.72 ? ["rootBack drg", C.touch] : ["rootFront", C.out]) : null;
  if (lit) put(lit[0], { glow: 0.75 * wave(), dye: lit[1] }); if (both < 1) put("rootFront", { glow: 0.75 * (1 - both), dye: C.out });
  // What presses on them, once it's answered: on the front root, and then where both have joined.
  const squash = st.answered ? ramp(st.since, 0.3, 1) : 0, wide = st.answered ? ramp(heard(st, "both roots"), -0.3, 0.6) : 0;
  const inK = eased(st, "in", show !== "front" && !(show === "dave" && st.k > 0.72)), outK = eased(st, "out", show !== "back" && !(show === "dave" && st.k > 0.42 && st.k < 0.72));
  for (const side of sides()) for (let k = 0; k < 3; k++) { const u = (c * 0.3 + k / 3) % 1, hurt = side === sides()[0]; if (inK > 0.02) run(hurt && wide > 0.5 ? side.in.slice(0, 29) : side.in, u, 0.0013, DYE.touch, inK); if (outK > 0.02) run(squash && hurt ? out.slice(0, 17) : side.out, u, 0.0013, DYE.out, outK); }
  if (squash) { const p = mix3(out[19], out[36], wide), dark = { glow: 0.5 * squash, dye: "#8a2b1c" }; put("rootFront", dark); if (wide) put("rootBack drg", { glow: 0.5 * wide, dye: "#1d3350" }); w.over.add(...p, 0.0042 + 0.002 * wide + 0.0006 * Math.sin(c * 5), hexOf(RED), 0.95 * squash); PRESS = p; }
  const off = show === "back" ? ramp(said(st, "The back"), -1.2, 2.2) : 1, turn = ((tall() ? 56 : 14) * Math.PI) / 180 * off, el = (lerp(62, 60, off) * Math.PI) / 180, x = -W * (tall() ? 2.15 : 1.72) * off, up = [-Math.sin(turn), Math.cos(turn) * Math.cos(el), Math.cos(turn) * Math.sin(el)];
  return shot([x, CUT - 0.003, MID[2] - 0.0005], lerp(0.0345, tall() ? 0.0365 : 0.05, off), rot(180, 2.5, 22), lerp(62, 60, off), { fog: 3, close: 0.004, tall: 1.5, up });
};
let PRESS = [0, -40, 0];
const AT = { back: () => sides()[0].in[74], drg: () => sides()[0].G, front: () => sides()[0].out[22], nerve: () => sides()[0].out[50] };
/** In the dark above the front root, clear of the ganglion. */
const OVER = () => { const [x, y, z] = AT.front(); return tall() ? [x - 0.005, y + 0.0017, z + 0.0029] : [x - 0.0012, y + 0.0026, z + 0.0045]; };

/* ---------- the tracts ---------- */
const WHERE = { trDown: [[0.74, 0.24], C.down, -1], trTouch: [[0.17, 0.66], C.touch, 1], trPain: [[0.69, -0.49], C.pain, 1] };
/** Signals going down into the slice, or coming up out of it. */
const stream = (name, k = 1) => { const [[a, b], dye, way] = WHERE[name], D = hexOf(dye); for (const m of [-1, 1]) { for (let i = 0; i < 7; i++) { const u = (now.clock * 0.4 + i / 7) % 1, h = way > 0 ? u : 1 - u, p = on(m * (a + 0.05 * Math.sin(i * 2.4)), b + 0.07 * Math.cos(i * 2.4)), e = k * Math.min(1, h * 9, (1 - h) * 2.4); for (let j = 0; j < 9; j++) { const y = 0.0115 * h - way * j * 0.00036; if (y > 0) w.dots.add(p[0], Y + y, p[2], 0.0011 * (1 - j / 11), D, (j ? 0.5 * (1 - j / 9) : 1) * e); } } for (let j = 0; j < 8; j++) { const p = on(m * a, b); haze([p[0], Y + 0.0016 * j, p[2]], 0.0021, D, 0.3 * k * (1 - j / 8)); } } };
const tract = (only) => (dt, st) => {
  K = st.k; ST = st; bed(); stump(); const pick = only ?? (st.answered ? st.b.ask && (heard(st, "For the spino") > -0.2 ? "trPain" : "trTouch") : null), turn = pick ? null : ["trDown", "trTouch", "trPain"][Math.floor(Math.min(0.999, st.k) * 3)];
  for (const n of Object.keys(WHERE)) { const lit = pick === n || (!st.b.ask && turn === n); put(n, { s: 1, dye: WHERE[n][1], glow: lit ? 0.85 * wave() : pick ? 0 : 0.3 }); const k = eased(st, n, lit); if (k > 0.02) stream(n, k); }
  sleeve(); put("sleeve", { g: 0.3 }); return above({ el: 50, d: 0.0365 });
};

/* ---------- what each level does ---------- */
// From behind on the right, and then round to the side for the leg, so that the cord, the muscle and the way between them can all be seen at once.
const ghostly = (leg) => { put("bones", { g: leg ? 0.16 : 0.26 }); put("leftLeg", { g: 0.16 }); if (leg) { put("pelvis", { g: 0.6 }); put("femur patella shin foot", { s: 1, g: 0 }); } put("spine", { g: 0.5 }); put("cord", { s: 1 }); put("roots", { s: 1 }); put("skull", { g: 0 }); };
const lit = (part, k) => put(part, { s: 1, glow: 0.3 + 0.62 * k, dye: "#ff8a4c" });
const mark = (y, k = 1) => w.over.add(...inCord(y, 0, 0), 0.03 + 0.003 * Math.sin(now.clock * 3), DYE.gold, 0.55 * k);
/** Where a root leaves the spine. */
const EXIT = { L3: [-0.021, 1.032, -0.019], L5: [-0.02, 0.983, -0.0315], S1: [-0.0202, 0.9378, -0.0453] }, leaves = (n, k = 1) => w.over.add(...EXIT[n], 0.026 + 0.003 * Math.sin(now.clock * 3), DYE.gold, 0.9 * k);
const ARMS = (o = {}) => shot(o.at ?? [-0.15, 1.115, 0], 0.7, rot(o.az ?? 226, 3, 20), o.el ?? 5, { fog: 0.1, fit: o.fit ?? 0.98, wide: o.wide ?? 0.5 }), LOWER = (o = {}) => shot(o.at ?? [-0.05, 0.57, o.z ?? 0], 1.45, rot(o.az ?? 250, 3, 20), 4, { fog: 0.06, fit: o.fit ?? 1.22 });
const SKIN = spread([[-0.212, 1.39, -0.03], [-0.238, 1.3, -0.03], [-0.258, 1.2, -0.028], [-0.27, 1.13, -0.024]], 8), NEXT = spread([[-0.244, 1.25, -0.03], [-0.262, 1.17, -0.02], [-0.276, 1.08, -0.01], [-0.292, 0.95, 0.018], [-0.302, 0.84, 0.045], [-0.3, 0.77, 0.065]], 12);
/** Each pair in turn lights up, down the back. Then one of them, and what it looks after. */
const pairs = (dt, st) => {
  const a = st.age, in2 = (word) => ramp(said(st, word), -0.3, 0.6); K = st.k; ST = st; ghostly(); const y = 1.5 - 0.58 * ramp(st.k, 0.02, 0.26); put("roots", { glow: 1.1 * (1 - ramp(st.k, 0.25, 0.32)), dye: GOLD, spot: [0, y, lerp(-0.02, -0.06, 0.5), 0.05] });
  if (said(st, "a group") > -0.9) { mark(1.497); lit("deltoid", order("C5", said(st, "a group") + 0.9, { every: 5 })); put("deltoid", { s: in2("a group") }); }
  arm({ k: 0.9 * ramp(st.k, 0.1, 0.3) }); aura(SKIN, 0.05, DYE.touch, 0.72 * in2("a patch")); aura(NEXT, 0.046, hexOf("#c08aff"), 0.72 * in2("Neighbours"));
  return between(shot([0, 1.24, -0.05], 0.82, rot(200, 3, 20), 5, { fog: 0.1 }), ARMS(), ramp(st.k, 0.1, 0.38));
};
const breathe = (dt, st) => { K = st.k; ghostly(); mark(1.505); order("C3b", st.age, { every: 3.8 }); const k = order("C3", st.age, { every: 3.8 }); lit("diaphragm", k); return shot([-0.01, 1.3, -0.01], 0.62, rot(208, 3, 20), 7, { fog: 0.12 }); };
/** The arm goes out to the side, and stays there. */
const abduct = (dt, st) => { K = st.k; ghostly(); mark(1.497); const t = said(st, "lifting"), up = ramp(t, -0.1, 1.7); order("C5", t + 1.05, { every: 99 }); lit("deltoid", Math.max(0.1, ramp(t, -0.15, 0.1))); arm({ out: 1.35 * up, from: [0, 0] }); return ARMS({ at: [-0.36, 1.14, 0], az: 236, wide: 0.86, fit: 0.9 }); };
/** A tap above a bent elbow, and it straightens. */
const elbow = (dt, st) => {
  K = st.k; ghostly(); mark(1.468); const t = said(st, "Tap just"), hit = t - 0.55, go = ramp(hit, 0.28, 0.75); strike(Math.max(-0.01, t - 0.35), ramp(t, -1.2, -0.7) * (1 - ramp(hit, 0.9, 1.5)), { tip: [-0.236, 1.128, -0.068], z: [0.1, -0.12, 1], h: [0.25, 0.9, 0] });
  order("C7", hit + 1.1, { every: 99 }); lit("triceps", ramp(hit, 0.15, 0.3)); arm({ bend: 1.45 * (1 - go) + 0.05 * Math.sin(now.clock * 1.4) * (1 - go), from: [0, 1.45] }); return ARMS({ at: [-0.17, 1.13, 0.03], az: 236, wide: 0.72, fit: 0.94 });
};
/** A bent knee straightens, and stays straight. Then it hangs, and a tap makes it kick. */
const knee = (dt, st) => {
  K = st.k; ghostly(1); const t = said(st, "straightens"), j = said(st, "give you"), hit = j - 0.5, up = ramp(t, 0.25, 1.25), rest = ramp(j, -0.75, 0.15), kick2 = hit > 0.18 ? Math.sin(Math.min(1, (hit - 0.18) / 0.22) * 1.571) * Math.exp(-Math.max(0, hit - 0.4) * 1.3) : 0;
  order("L3", t + 0.8, { every: 99, size: 0.014, r: 0.0029, go: posed }); lit("quads", Math.max(0.12, up * (1 - rest), kick2)); leaves("L3", ramp(st.age, 0.3, 1));
  const sit = ramp(st.age, 0, 1.3); now.hip = -0.4 * sit; now.knee = 0.95 * sit * (1 - up) + rest * (0.85 - 0.5 * kick2); strike(hit, ramp(j, -0.5, -0.1) * (1 - ramp(hit, 1.4, 2))); return LOWER({ z: 0.17 * sit, az: 254 });
};
const ankle = (dt, st) => {
  K = st.k; ST = st; ghostly(1); const s1 = said(st, "S1") > -0.3, sit = 1 - ramp(st.age, 0, 1); now.hip = -0.4 * sit; now.knee = 0.85 * sit;
  if (s1) { const hit = said(st, "ankle jerk") - 0.3, k = ramp(hit, 0.15, 0.3) * (1 - ramp(hit, 0.7, 1.3)); order("S1", hit + 1.2, { every: 99, size: 0.014, r: 0.0029 }); lit("calf", Math.max(0.1, k)); leaves("S1"); now.foot = 0.42 * k; bigToe(0); if (hit > 0 && hit < 0.6) w.over.add(-0.083, 0.15, -0.085, 0.03 + 0.06 * hit, DYE.white, 0.9 * Math.exp(-hit * 7)); }
  else { const t = said(st, "lifts"), k = ramp(t, 0, 0.5); order("L5", t + 1.3, { every: 99, size: 0.014, r: 0.0029 }); lit("toe", Math.max(0.1, k)); leaves("L5", ramp(st.age, 0.3, 1)); now.foot = -0.12 * k; bigToe(0.75 * k); }
  return LOWER({ z: 0.17 * (1 - ramp(st.age, 0, 1.4)), az: 254 });
};
/** The test, and then what's lost when the root is damaged. */
const root = (dt, st) => {
  ghostly(1); const q = st.answered ? st.since : 0, bad = heard(st, "damage"); K = q; ST = st; put("roots", { s: 1 });
  if (q) { const k = bad > 0 ? 0 : order("L5", q, { lag: 0.3, every: 3.4, size: 0.014, r: 0.0029 }); order("L5", -1, { r: 0.0029 }); if (bad > 0) wireOn("wayL5", 1, { base: 1.3, fire: 0, gone: ROOTCUT(), wide: 0.004 + 0.008 * ramp(bad, 0, 0.4), hot: 0.5 + Math.exp(-bad), head: bad * 0.8 }); lit("toe", k); if (bad > 0) put("toe", { glow: 0.7, dye: "#6d5a66" }); leaves("L5", bad > 0 ? 0.4 : 1); now.foot = lerp(0.2 - 0.3 * k, 0.45, ramp(bad, 0.3, 1.4)); bigToe(0.75 * k); } else { put("legNerves", { g: 0.35 }); now.foot = 0.2; }
  const view = LOWER({ az: 254 }); return q ? between(view, LOWER({ at: [-0.07, 0.3, 0.02], az: 262, fit: 0.72 }), ramp(heard(st, "a common"), -0.6, 1.8)) : view;
};
let cutAt; const ROOTCUT = () => { const q = ways().L5; return (cutAt ??= q.at[q.pts.findIndex((p) => p[1] < 0.985)]); };

export default {
  id: "cord", name: "Inside the spinal cord",
  scenes: [
    { id: "length", name: "Shorter than you’d think", beats: [
      { say: "The **spinal cord** runs down inside the backbone, but it’s shorter than you’d think. It stops at about L1 to L2.", at: 1, see: down, tags: [timed(inCord(1.083, 0, 0), "End of the cord", 0, 0.55), timed([0.026, 1.118, -0.03], "L1", 1, 0.66), timed([0.027, 1.084, -0.025], "L2", 1, 0.72)] },
      { say: "Below that, the roots carry on by themselves. They’re called the **cauda equina**, Latin for horse’s tail.", at: 2, see: down, tags: [timed([-0.0035, 1.006, -0.027], "Cauda equina", 0, 0.3)] },
      { say: "Pressure on those roots is an emergency: call 999, or go to A&E.", at: 3, see: down },
      { say: "The signs are numbness round the saddle area, new bladder or bowel trouble, or pain or weakness in both legs.", at: 4, see: down, tags: [when([-0.05, 0.835, -0.085], "Saddle area", 0, "numbness"), when([0.01, 0.9, 0.02], "Bladder and bowel", 1, "bladder"), when([-0.1, 0.52, -0.02], "Both legs", 0, "pain or")] },
      { ask: { q: "Why is a needle for a lumbar puncture put in low down in the back?", a: ["The fluid is only found there", "The cord has already ended", "There are no nerve roots there"], right: 1, why: "The fluid carries on down past the end of the cord, with the roots hanging in it. So there’s no cord to hit." }, see: puncture, tags: [timed(inCord(1.085, 0, 1), "End of the cord", 1, 1.6), timed([0, 0.995, -0.128], "Needle", 0, 2.6)] },
    ] },
    { id: "slice", name: "Cut it across", beats: [
      { say: "Cut it across, and look down from behind. The back of the body is nearest to you, though many books print it the other way up.", see: cut, tags: [timed(SIDES[0][0], "Back", 0, 5), timed(SIDES[1][0], "Front", 0, 5), timed(inCord(CUT, 1.02, 0), "Left", 1, 5), timed(inCord(CUT, -1.02, 0), "Right", 0, 5)], hold: 0.8 },
      { say: "Grey matter makes a butterfly in the middle, with horns pointing back and front.", see: slice("greyCut", "#ff9cc8"), tags: [...SIDES, timed(() => on(-0.13, 0), "Grey matter", 0, 0.05)] },
      { say: "The **back horn|posterior-horn** is where news arrives.", see: slice("hornBack", "#8fa0ff", arrive), tags: [...SIDES, [on(-0.44, 0.56), "Back horn"]] },
      { say: "The **front horn|anterior-horn** is where orders leave. It holds the lower motor neurons.", see: slice("hornFront", "#ff9a4c", leave), tags: [...SIDES, [on(-0.5, -0.5), "Front horn"]] },
    ] },
    { id: "roots", name: "In at the back, out at the front", beats: [
      { say: "At each level, two roots join the cord on each side. The **back root|dorsal-root** carries feeling in.", lit: "back", see: roots, tags: [timed(AT.back, "Back root", 0, 0.45)] },
      { say: "The **front root|ventral-root** carries orders out to the muscles.", lit: "front", see: roots, tags: [[AT.front, "Front root", 1, 0, OVER]] },
      { say: "They meet to make one **spinal nerve**, which carries both.", lit: "nerve", see: roots, tags: [[AT.nerve, "Spinal nerve", 1]] },
      { say: "To remember it, think of DAVE: dorsal afferent, ventral efferent.", lit: "dave", see: roots, tags: [timed(AT.back, "Dorsal: afferent, in", 0, 0.5), [AT.front, "Ventral: efferent, out", 1, (st) => st.k >= 0.74, OVER]] },
      { ask: { q: "A disc presses on just the front root. What would you expect?", a: ["Numb skin, with normal strength", "Weak muscles, with normal feeling"], right: 1, why: "The front root is only orders going out. In real life a disc usually catches both roots, or the nerve, so you’d often find both." }, lit: "ask", see: roots, tags: [[() => PRESS, "Pressed here", 0, (st) => heard(st, "both roots") < -0.4], [() => PRESS, "Pressed here", 1, (st) => heard(st, "both roots") > 0.3]] },
    ] },
    { id: "tracts", name: "Three tracts to know", beats: [
      { say: "You’ve ridden along three tracts. This is where they sit, on both sides.", see: tract(), tags: SIDES },
      { say: "The **corticospinal|corticospinal-tract** goes down, at the side. It carries orders to move, for the same side of the body.", see: tract("trDown"), tags: [[on(-0.74, 0.24, CUT + 0.0085), "Corticospinal", 1], SIDES[0]] },
      { say: "The **dorsal columns** go up, at the back. They carry fine touch, vibration and position, from the same side.", see: tract("trTouch"), tags: [[on(-0.17, 0.66), "Dorsal columns"], SIDES[0]] },
      { say: "The **spinothalamic|spinothalamic-tract** goes up, towards the front. It carries pain and temperature, from the opposite side.", see: tract("trPain"), tags: [[on(-0.69, -0.49, CUT + 0.0075), "Spinothalamic", 1], SIDES[0]] },
      { ask: { q: "Someone can’t feel a tuning fork on their foot, or tell which way you’ve moved their toe. Which tract?", a: ["Dorsal columns", "Spinothalamic", "Corticospinal"], right: 0, why: "Vibration and position travel in the dorsal columns. For the spinothalamic tract you’d use something sharp, or something warm and something cold." }, see: tract(), tags: [[() => on(-0.17, 0.66), "Dorsal columns"], [() => (ST?.answered && heard(ST, "For the spino") > 0 ? on(-0.69, -0.49, CUT + 0.0075) : [0, -40, 0]), "Spinothalamic", 1]] },
    ] },
    { id: "levels", name: "What each level does", beats: [
      { say: "Nearly every pair of spinal nerves has a group of muscles, a **myotome**, and a patch of skin, a **dermatome**. Neighbours overlap.", see: pairs, tags: [when([0.012, 1.492, -0.02], "C5", 1, "a group", -0.6), when([-0.2, 1.385, -0.06], "Its muscle", 0, "a group"), when([-0.25, 1.24, -0.02], "Its skin", 0, "a patch"), when([-0.285, 0.98, 0.02], "C6’s skin", 0, "Neighbours")] },
      { say: "C3, 4 and 5 work the diaphragm, so they keep you breathing.", see: breathe, tags: [[[0.012, 1.5, -0.018], "C3, 4 and 5", 1], timed([-0.075, 1.2, -0.05], "Diaphragm", 0, 0.25)] },
      { say: "For C5, test shoulder abduction: lifting the arm out to the side.", see: abduct, tags: [[[0.012, 1.492, -0.02], "C5", 1], [[-0.19, 1.345, -0.07], "Deltoid", 1]] },
      { say: "C7 gives you the **triceps reflex**. Tap just above the elbow, and it straightens.", see: elbow, tags: [[[0.012, 1.463, -0.03], "C7", 1], [[-0.19, 1.24, -0.075], "Triceps", 1]] },
      { say: "L3 straightens the knee, and L3 and L4 give you the **knee jerk**.", see: knee, tags: [[EXIT.L3, "L3 root", 1], [() => posed([-0.1, 0.64, 0.05]), "Quadriceps"]] },
      { say: "L5 lifts the big toe. S1 gives you the **ankle jerk**.", see: ankle, move: 0.5, hold: 1.2, tags: [timed(EXIT.L5, "L5 root", 1, 0, 0.36), timed([-0.075, 0.06, 0.12], "Big toe", 0, 0, 0.36), when(EXIT.S1, "S1 root", 1, "S1"), when([-0.085, 0.35, -0.085], "Calf", 1, "S1")] },
      { ask: { q: "Someone can’t lift their big toe, and trips over their toes. Which root would you check first?", a: ["L3", "S1", "L5"], right: 2, why: "Big toe extension is the test for L5, and damage to that root is a common cause of foot drop." }, see: root, tags: [[EXIT.L5, "L5 root", 1]] },
    ] },
  ],
};
