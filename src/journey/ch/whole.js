// Chapter 1: the whole system, from the outside.
import * as sound from "../sound.js";
import { now, put, shot, tall, thread, w } from "../stage.js";
import { hex } from "../gfx.js";
import { ease } from "../maths.js";
import { inCord } from "../roads";
import { CUT } from "../bench.js";
import { haze } from "../extras.js";
import { at3, bed, between, CELL, clampK, from, ghost, MID, mould, said, SIDES, slab, told, unseen, wave, wholeBody } from "../sets.js";

const GOLD = "#ffcf6a", CORE = "#ff9a5c", BONE = "#dfe6ff", SYM = "#ff6a4c", PARA = "#5fdcc4", CALM = "#ffe2b0";
/** Time that only this scene keeps: it runs on from one line to the next, and never jumps. */
const clock = (st, dt, k = "t") => (st.sc[k] = (st.sc[k] ?? 0) + dt);
/** Slow and even at both ends. */
const glide = (k) => { k = clampK(k); return k * k * k * (k * (6 * k - 15) + 10); };
/** A laptop's screen is low and wide, so the camera stands further back. */
const back = (d, k = 1.28) => (tall() ? d : d * k);
const sway = (wide, speed = 0.15) => wide * Math.sin(now.clock * speed);

/** How far a move that runs on over several lines has got. Each line says where it gets to (`to`), and it never stops or starts with a jerk. */
const travel = (st, dt, was) => { const { sc, b } = st; sc.way ??= was; const left = st.T ? Math.max(1.1, st.T - st.age) : 5, r = (b.to - sc.way) / left; sc.pace = (sc.pace ?? 0) + (r - (sc.pace ?? 0)) * (1 - Math.exp(-dt * 1.8)); return (sc.way = Math.min(1, sc.way + sc.pace * dt)); };
/** The head to the hips, from behind. */
const upper = (az) => shot([0, 1.3, -0.03], back(1.08, 1.32), az, 3, { fog: 0.06 });

/* ---------- one system ---------- */
/** One long, slow pull-out from the title, over five lines. Then it holds, and moves in a little on the top half for the nerves that leave it. */
const system = (dt, st) => {
  const { b, sc } = st, t = clock(st, dt);
  if (sc.az === undefined) { const q = now.shot?.q, f = q && !b.was && Math.abs(now.shot.at.y - 1.5) < 0.03 ? (Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)) * 180) / Math.PI : 146; sc.az = ((f % 360) + 360) % 360; }
  const p = travel(st, dt, b.was ?? 0), { is } = b, G = { brain: 0, cord: 0, nerves: 0.35 };
  put("skeleton", { g: 0.5 - 0.12 * p }); put("skull", { g: 0.3 + 0.08 * p }); put("spine", { g: 0.6 - 0.2 * p }); put("pelvis leg leftLeg", { g: 0.42 * ease(p * 3) });
  put("cortex", { s: 1, busy: 0.95 }); put("cerebellum stem cord", { s: 1 }); put("pns", { g: 1, glow: 0.35, dye: GOLD }); put("cranial", { g: 0.8, glow: 0.35, dye: GOLD });
  if (is === "all") {
    // The light runs from the brain, down the cord and out along the nerves.
    const c = said(st, "cord"), n = said(st, "nerves"), f = from(st, "Folds", 0.9) * (1 - 0.6 * from(st, "nerves", 1.2)), s = ease((n - 0.2) / 1.6);
    put("cortex cerebellum stem", { glow: 0.34 * f, dye: "#ffb48a" }); put("cord", { glow: 0.95 * ease(c / 0.3), dye: GOLD, spot: c > 0 ? [0, 1.6, -0.03, 0.1 + 0.62 * ease(c / 1.1)] : null });
    put("cranial pns", { g: 1 - s, s, glow: n > -0.15 ? 1.05 * ease((n + 0.1) / 0.3) : 0.3 * (1 - ease(st.age / 0.8)) + 0.04, spot: n > -0.15 ? [0, 1.44, -0.03, 0.06 + 1.75 * glide((n + 0.1) / 2.9)] : null });
  }
  if (is === "centre" || is === "bone") {
    const bone = is === "bone", a = bone ? from(st, "skull", 0.9) : 0, c = bone ? from(st, "spine", 0.9) : 0, x = bone ? 1 : from(st, "brain", 0.7), y = bone ? 1 : from(st, "spinal", 0.7);
    put("pns", { g: 0.2, glow: 0 }); put("cranial", { g: 0, glow: 0 }); put("skeleton pelvis leg leftLeg", { g: 0.3 }); put("cortex cerebellum stem", { busy: 0.7, glow: 0.62 * x * wave(2), dye: CORE }); put("cord", { glow: 1.05 * y * wave(2), dye: CORE });
    put("skull", { s: a }); put("spine", { s: c });
  }
  if (is === "outer") { const k = said(st, "outside"), lit = ease((k + 0.4) / 0.4); put("bones", { g: 0.32 }); put("cortex", { s: 0, g: 0.3 }); put("cerebellum stem cord", { s: 0, g: 0.35 }); put("cranial", { s: 1, g: 0, glow: 0.8 * lit }); put("pns", { s: 1, g: 0, glow: 1.15 * lit * wave(), spot: [0, 1.35, -0.03, 0.05 + 2.1 * glide((k + 0.4) / 2.2)] }); }
  if (is === "pairs") {
    const one = from(st, "Twelve", 0.7, 0.3), two = from(st, "thirty", 0.9, 0.3);
    put("bones", { g: 0.26 }); put("skull", { g: 0.14 }); put("cortex", { s: 0, g: 0.14 }); put("cerebellum", { s: 0, g: 0.16 }); put("stem", { s: 0, g: 0.5 }); put("cord", { s: 1 });
    put("cranial", { s: 1 - 0.99 * two, g: 0.3 * two, glow: 1.2 * one * (1 - two) * wave() }); put("pns", { s: 0, g: 0.14, glow: 0 });
    put("roots", { s: two, g: 0.4 * (1 - two), glow: 1.15 * two, dye: GOLD, spot: [0, 1.5, -0.04, 0.05 + 0.85 * glide(said(st, "thirty") / 2.2)] });
  }
  const turn = glide(p), az = sc.az + (180 - sc.az) * turn, near = shot([0, tall() ? 1.5 : 1.49, -0.01], tall() ? 0.6 : 0.66, az, 5, { fog: 0.12 }), all = wholeBody(180, { fit: 1.76 });
  all.q.copy(shot([0, 0, 0], 1, az + sway(5, 0.13) * turn, 3).q); const view = between(near, all, p); if (is !== "pairs") return view;
  return between(view, upper(180 + sway(3, 0.13)), (sc.in = glide(clock(st, dt, "near") / 4.2)));
};

/* ---------- news in, orders out ---------- */
const LANE = [["wireDown", "d"], ["wireTouch", "t"], ["wirePain", "p"]];
const wires = (o, base = 0.42) => { for (const [n, k] of LANE) thread(`${n}R ${n}L`, o[k], { base, speed: n === "wirePain" ? 0.4 : 0.75 }); };
/** One move: from the top half, where the last one ended, slowly down to the legs. Once the question is answered, it follows the pain up again. */
const ways = (o) => (dt, st) => {
  ghost(); put("roots armNerves trunkNerves legNerves", { g: 0.1 }); wires(o(st)); const { b } = st;
  const legs = shot([0, 0.5, 0], 0.72, 187 + sway(3), 3, { fog: 0.06 }); let view;
  if (b.ask) { const up = glide((st.since - 0.3) / 3.3), t = Math.max(0, st.since - 0.3); view = st.answered ? between(legs, shot([0, 1.36 - 0.006 * t, -0.02], back(0.92 + 0.012 * t, 1.3), 178 - 1.4 * t, 4, { fog: 0.06 }), up) : legs; } else view = between(upper(180), legs, glide(travel(st, dt, b.was)));
  if (b.ask && st.answered) { // News reaching the brain, then orders setting off from it.
    const a = from1(st, "arrives", 0.6) * (1 - from1(st, "efferent", 0.5)), e = from1(st, "efferent", 0.5) * (1 - from1(st, "Sensory", 0.5)) + from1(st, "motor", 0.5), s = from1(st, "Sensory", 0.5) * (1 - from1(st, "motor", 0.5)), f = (now.clock * 0.8) % 1;
    for (const m of [1, -1]) { w.over.add(m * 0.022, 1.655, -0.035, 0.018 + 0.04 * f, hex("#2fd08a"), (a + s) * (1 - f)); w.over.add(m * 0.022, 1.672, -0.014, 0.05 - 0.032 * f, hex("#ff5a3a"), e * f); }
  }
  return view;
};
/** The same as from, for the explanation after a question. */
const from1 = (st, word, secs = 0.8, early = 0.15) => ease((told(st, word) + early) / secs);

/* ---------- what runs itself ---------- */
/** A light that beats where the heart is, so many times a second. */
const heart = (st, dt, rate, k = 1) => {
  const was = st.sc.heart ?? 0, p = (st.sc.heart = was + dt * rate), f = p % 1, a = Math.exp(-f * 8) + (f > 0.27 ? 0.7 * Math.exp(-(f - 0.27) * 10) : 0), at = [0.012, 1.262, 0.038];
  w.dots.add(...at, 0.05 + 0.03 * a, hex("#ff5a4a"), (0.16 + 0.75 * a) * k); w.dots.add(...at, 0.022 + 0.008 * a, hex("#ffb09a"), (0.1 + 0.7 * a) * k);
  if (Math.floor(p) !== Math.floor(was) && st.age !== st.sc.beatAt && k > 0.5 && !(st.b.ask && st.age > 5)) sound.play("beat"); st.sc.beatAt = st.age;
};
const HEART = [0.012, 1.262, 0.038];
let chainAt;
/** Where the sympathetic chain runs at a height, on the left. */
const chain = (y) => { chainAt ??= (() => { const a = w.parts.chain.solid.geometry.getAttribute("position"), rows = []; for (let i = 0; i < a.count; i++) if (a.getX(i) > 0) { const k = Math.round(a.getY(i) * 100), r = (rows[k] ??= [0, 0, 0]); r[0] += a.getX(i); r[1] += a.getZ(i); r[2]++; } return rows; })(); const k = Math.round(y * 100), r = chainAt[k] ?? chainAt[k - 1] ?? chainAt[k + 1] ?? [0.02, -0.05, 1]; return [r[0] / r[2], y, r[1] / r[2]]; };
const T1 = 1.418, L2 = 1.148, EYE = [0.0305, 1.5945, 0.074], LUNG = [0.058, 1.315, 0.005];
/** The two chains, bright and thick enough to follow, with the cells in each of their swellings glowing. */
const chains = (k, dye = SYM) => { put("chain", { s: 1, g: 0.5, glow: 1.5 * k, dye }); mould("chain", { swell: 0.0009 * k }); if (k > 0.02) for (let i = 0; i < 22; i++) for (const m of [1, -1]) { const y = 1.49 - i * 0.0163, [x, , z] = chain(y); w.dots.add(m * x, y, z, 0.012, hex(dye), k * (0.55 + 0.16 * Math.sin(now.clock * 4 - i * 0.7))); } };
/** The stretch of cord they come from, softly lit. The rest of it stays as it is. */
const source = (k) => { put("cord", { s: 0, g: 0.6 + 0.4 * k, glow: 1.25 * k, dye: SYM, spot: [0, (T1 + L2) / 2, -0.055, 0.088] }); leaving(k); };
/** Something getting wider: a soft light that opens at each side. */
const widen = (at, r, k, dye) => { if (k > 0.01) for (const m of [1, -1]) { haze([m * at[0], at[1], at[2]], r * (0.5 + 0.5 * k) * (0.97 + 0.03 * Math.sin(now.clock * 2)), hex(dye), 1.5 * k); } };
/** Signals leaving the cord for the chain, all the way from T1 to L2. */
const leaving = (k) => { for (let i = 0; i < 14; i++) for (const m of [1, -1]) { const y = T1 + ((L2 - T1) * i) / 13, f = (now.clock * 0.6 + i * 0.13 + (m > 0 ? 0 : 0.5)) % 1, a = inCord(y, 0.7, -0.9), b = chain(y); w.dots.add(m * (a[0] + (b[0] - a[0]) * f), y, a[2] + (b[2] - a[2]) * f, 0.006, hex(SYM), k * Math.sin(Math.PI * f) * 0.9); } };
const auto = (dt, st) => {
  const { part } = st.b, t = clock(st, dt), q = !!st.b.ask, ans = q && st.answered ? ease(st.since / 0.8) : 0;
  put("bones", { g: 0.34 }); put("cortex", { g: 0.22 }); put("cerebellum", { g: 0.35 }); put("stem cord", part === "som" ? { s: 1 } : { s: 0, g: 0.55 });
  if (part === "som") {
    const pull = from(st, "moves", 0.9), feel = from(st, "brings", 0.9);
    put("trunkNerves armNerves legNerves roots", { g: 0.6, s: 1, glow: 0.4 + 0.34 * feel * wave(), dye: GOLD });
    put("deltoid biceps triceps quads hamstrings calf buttock tibialis", { g: 0.9 * pull, glow: 0.75 * pull * (1 - 0.75 * feel), dye: "#ff6a4c" });
    // Once round, from the back to the front.
    return wholeBody(190 - 158 * glide(t / 7), { fit: 1.76 });
  }
  const both = part === "both" ? 1 : 0, calmer = ans ? from1(st, "parasympathetic", 0.9) : 0, sym = part === "sym" || part === "symOut" ? 1 : ans * (1 - 0.8 * calmer), para = part === "par" || part === "parOut" ? 1 : calmer, split = part === "sym" ? from(st, "sympathetic", 0.6) : 1;
  put("trunkNerves armNerves legNerves", { g: 0.1 });
  const pale = both || (part === "sym" && split < 1) ? CALM : null;
  if (both || (q && !ans)) put("chain", { s: 1, g: 0.5, glow: both ? 0.85 * wave() : 0, dye: CALM }); else if (sym) chains(sym * (part === "sym" ? 0.5 + 0.5 * split : 1), pale ?? SYM);
  if (both || para || q || (part === "sym" && split < 1)) put("cn10", { s: q ? Math.max(1 - ans, calmer) : 1, g: 0.5 - 0.3 * ans, glow: both ? 0.85 * wave() : q ? 1.25 * calmer * wave(2) : part === "sym" ? 0.85 * (1 - split) : 1.25 * para * wave(2), dye: both || !para ? CALM : PARA });
  if (part === "par") put("cn3 cn7 cn9", { s: 1, g: 0.3, glow: 0.9 * (1 - 0.75 * from(st, "Most", 0.8)), dye: PARA });
  if (part === "symOut") { source(from(st, "T1", 0.6, 0.3) * (1 - 0.45 * from(st, "Your", 1))); widen(LUNG, 0.062, from(st, "airways", 0.9), "#9fd4ff"); widen(EYE, 0.021, from(st, "pupils", 0.8), "#ffe2a8"); }
  if (ans) source(ans * (1 - calmer));
  // How hard the heart is working, so far into the line.
  if (part === "both") heart(st, dt, 1.1, from(st, "heart", 0.8)); if (part === "sym") heart(st, dt, 1.1); if (part === "symOut") heart(st, dt, 1.1 + 1.3 * from(st, "heart", 1.6)); if (part === "par") heart(st, dt, 1.3); if (part === "parOut") heart(st, dt, 1.3 - 0.6 * from(st, "heart", 2)); if (q) heart(st, dt, 2.5 - 1.5 * ease(calmer && told(st, "slow") / 2.5));
  if (part === "parOut") { const k = from(st, "digestion", 1); for (let i = 0; i < 26; i++) { const f = (now.clock * 0.16 + i * 0.0385) % 1, a = i * 2.4; w.dots.add(Math.cos(a) * 0.055 * (0.5 + 0.5 * Math.sin(i)) + 0.005, 1.19 - 0.13 * f, 0.045 + Math.sin(a) * 0.02, 0.011, hex(PARA), 0.5 * k * Math.sin(Math.PI * f)); } }
  const close = q ? glide((st.since ?? 0) / 5) * ans : 0, room = glide(st.sc.room = clampK((st.sc.room ?? 0) + (q && !st.answered ? dt : -dt) / 2));
  return shot([0.004 * close, 1.335 - (part === "symOut" ? 0.01 : 0) + 0.012 * close + 0.012 * room, 0], back((part === "symOut" ? 0.91 : 0.93) - (tall() ? 0.13 : 0.02) * close + (tall() ? 0.26 : 0.06) * room, 1.44), 34 - 15 * glide(st.sc.turn = Math.min(1, (st.sc.turn ?? 0) + (sym || q ? dt / 5 : 0))) + sway(6), 4, { fog: 0.08, tall: 1.36 });
};

/* ---------- inside and outside words ---------- */
/** Where nerve cells have their bodies in the slice: dots inside the butterfly, and a knot of them in its front horn. */
const dice = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const inside = (m, [a, b, ra, rb], i) => { const q = Math.sqrt(dice(i, 1)), t = dice(i, 2) * 6.283; return inCord(CUT + 0.00035, m * (a + ra * q * Math.cos(t)), b + rb * q * Math.sin(t)); };
const HORNS = [[0.46, -0.4, 0.1, 0.22], [0.42, 0.5, 0.07, 0.2], [0.34, 0.06, 0.1, 0.16]], KNOT = [0.47, -0.45, 0.075, 0.12];
const PINK = hex("#ffc2dc"), SKY = hex("#a8d4ff"), CREAM = hex("#fff2d4");
const cells = (k) => { if (k > 0.02) for (let i = 0; i < 96; i++) { const p = inside(i % 2 ? 1 : -1, HORNS[i % 3], i), r = 0.00028 + 0.0002 * dice(i, 3); w.dots.add(...p, r * 1.5, PINK, k * (0.5 + 0.3 * Math.sin(now.clock * 2 + i)) * clampK(k * 2.2 - dice(i, 4))); } };
/** The cut ends of the long fibres, twinkling all over the white matter. */
const ends = (k) => { if (k > 0.02) for (let i = 0; i < 230; i++) { const t = dice(i, 5) * 6.283, q = 0.62 + 0.3 * dice(i, 6), a = q * Math.cos(t), b = q * Math.sin(t); if (Math.abs(a) < 0.12 && b < 0 || Math.hypot((Math.abs(a) - 0.46) / 0.16, (b + 0.42) / 0.3) < 1 || Math.hypot((Math.abs(a) - 0.44) / 0.14, (b - 0.55) / 0.3) < 1) continue; w.dots.add(...inCord(CUT + 0.0003, a, b), 0.00026, CREAM, k * clampK(k * 2 - dice(i, 7)) * (0.35 + 0.35 * Math.sin(now.clock * 2.6 + i * 1.7))); } };
const knot = (k, dye) => { if (k > 0.02) for (let i = 0; i < 44; i++) { const p = inside(i % 2 ? 1 : -1, KNOT, i + 200); w.dots.add(...p, 0.00036, dye, k * (0.6 + 0.3 * Math.sin(now.clock * 2.4 + i))); } };
const swelling = (k) => { if (k > 0.02) for (const S of [w.bench.R, w.bench.L]) for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 26); w.over.add(S.G[0] + Math.cos(a) * q * 0.0019, S.G[1] + 0.0011, S.G[2] + Math.sin(a) * q * 0.0011, 0.00032, SKY, k * 0.55); } };
/** The slice, seen from behind and above. Everything is quiet until its word is said. */
const slice = (dt, st) => {
  const b = st.b, t = clock(st, dt, "s"); unseen(); bed();
  let view = slab({ az: 180 + sway(5), d: 0.036 });
  // From over the right-hand nerve, for what's outside the cord.
  const wide = shot([MID[0] - 0.0128, CUT - 0.004, MID[2] - 0.0005], 0.056, 176 + sway(5), 47, { fog: 3, close: 0.004, tall: 1.5 });
  if (b.cut === "start") view = slab({ az: 171 + 9 * glide(t / 6) + sway(5) * glide(t / 6), d: 0.0405 - 0.0045 * glide(t / 6), el: 47 + 5 * glide(t / 6) });
  if (b.cut === "matter") { view = between(view, shot([MID[0] - 0.0018, CUT - 0.003, MID[2] - 0.001], 0.037, 180 + sway(5), 52, { fog: 3, close: 0.004, tall: 1.5 }), glide(st.age / 2.5)); const g = from(st, "Grey", 0.6), h = from(st, "White", 0.8); put("greyCut", { glow: 0.8 * g * (1 - 0.85 * h), dye: "#ff8cc0" }); cells(g * (1 - 0.7 * h)); put("white", { glow: 0.88 * h * wave(2), dye: "#ffe6c2" }); ends(h); }
  if (b.cut === "tract") { const g = from(st, "tract", 0.6, 0.5), h = from(st, "Outside", 0.8); put("trDown trTouch trPain", { s: g, glow: g * (1 - 0.4 * h), dye: GOLD }); put("nerveOut", { glow: 1.1 * h * wave(), dye: GOLD }); view = between(view, wide, glide((said(st, "Outside") + 0.8) / 2)); }
  if (b.cut === "cluster") { const g = from(st, "ganglion", 0.6, 0.9), h = from(st, "Inside", 0.7); put("drg", { glow: 0.95 * g * (1 - 0.8 * h), dye: "#5aa9ff" }); swelling(g * (1 - 0.6 * h)); knot(h, PINK); put("hornFront", { s: h, glow: 0.9 * h, dye: "#ff8cc0" }); view = between(wide, view, glide((said(st, "Inside") + 0.6) / 1.7)); }
  if (b.ask) { const a = st.answered ? ease(st.since / 0.7) : 0; const h = from1(st, "outside", 0.8);
    // First the bundles inside. Then along to where they've left the cord, and it's a nerve.
    if (a) { put("trTouch trPain trDown", { s: a, glow: a * wave() * (1 - 0.55 * h), dye: GOLD }); put("nerveOut", { glow: 1.1 * h * wave(), dye: GOLD }); view = between(between(view, slab({ az: 176 + sway(5), d: 0.032 }), glide((st.since - 0.6) / 3)), wide, glide((told(st, "The same") + 0.2) / 2.8)); } }
  return view;
};
const deep = (dt, st) => {
  const t = clock(st, dt, "g"), k = from(st, "basal", 0.9, 0.6); unseen();
  put("cortex", { g: 0.26 }); put("cerebellum", { g: 0.22 }); put("stem", { g: 0.4 }); put("skull", { g: 0.2 }); put("spine cord", { g: 0.4 }); put("ganglia", { s: 1, glow: 0.35 + 0.5 * k * wave(2), dye: "#b98cff" });
  return shot([0, 1.63, -0.005], 0.33, 46 - 3.4 * t, 9, { fog: 0.2 });
};
/** Falling in: from behind the head, straight down to one place on the brain. */
const dive = (dt, st) => {
  const t = clock(st, dt, "d"); unseen(); put("bones", { g: 0.3 }); put("skull", { g: 0.34 * (1 - glide((t - 1.5) / 1.6)) }); put("cortex cerebellum stem cord", { s: 1, busy: 0.95 }); put("pns", { g: 0.6, glow: 0.35, dye: GOLD }); now.dust = 0.7;
  return between(shot([0, 1.61, -0.015], 0.5, 158, 12, { fog: 0.15 }), shot(at3(CELL, 0.0015, 0.004, -0.002), 0.06, 152, 34, { fog: 1.5, close: 0.012 }), glide((t + 0.2) / 6));
};

const tellTag = (word, early = 0.1, until) => (st) => told(st, word) > -early && (!until || told(st, until) < 0.1);
const tagged = (word, early = 0.1, until) => (st) => said(st, word) > -early && (!until || said(st, until) < 0.1);

/** How strongly each kind of wire shows: as the line says, or as the explanation does. */
const WAYS = ways((st) => { const { b } = st; if (!st.answered) return b; if (told(st, "motor") > -0.1) return { d: 1, t: 0.1, p: 0.1 }; if (told(st, "Sensory") > -0.1) return { d: 0.06, t: 1, p: 1 }; if (told(st, "efferent") > -0.1) return { d: 1, t: 0.06, p: 0.1 }; return { d: 0.05, t: 0.1, p: 1 }; });

export default {
  id: "whole", name: "The whole system",
  scenes: [
    { id: "parts", name: "One system", beats: [
      { say: "Everything you feel, think and do runs through this.", see: system, was: 0, to: 0.3, move: 1.6 },
      { say: "Folds of brain, a cord down your back, and nerves reaching every fingertip and toe.", see: system, is: "all", was: 0.3, to: 0.97, hold: 2.3 },
      { say: "The brain and spinal cord are the centre. Together they’re the **central nervous system**.", see: system, is: "centre", was: 0.97, to: 0.98 },
      { say: "They’re kept inside bone: the skull, and the spine.", see: system, is: "bone", was: 0.98, to: 0.99, hold: 0.9 },
      { say: "All the nerves outside the brain and cord are the **peripheral nervous system**.", see: system, is: "outer", was: 0.99, to: 1, hold: 0.4 },
      { say: "Twelve pairs of nerves leave the brain, and thirty-one pairs leave the spinal cord.", see: system, is: "pairs", was: 1, to: 1, hold: 1, tags: [[[-0.022, 1.566, -0.01], "12 pairs", 0, tagged("Twelve", -0.5, "thirty")], [[-0.03, 1.31, -0.06], "31 pairs", 0, tagged("thirty", -0.8)]] },
    ] },
    { id: "ways", name: "News in, orders out", beats: [
      { say: "A nerve fibre only carries messages one way.", was: 0, to: 0.16, see: WAYS, d: 1, t: 1, p: 1, move: 1.6 },
      { say: "**Afferent** fibres bring news in. Here, touch is blue and pain is green.", was: 0.16, to: 0.4, see: WAYS, d: 0.05, t: 1, p: 1 },
      { say: "**Efferent** fibres take orders out. Red is an order to move.", was: 0.4, to: 0.86, see: WAYS, d: 1, t: 0.05, p: 0.05 },
      { say: "Most nerves in your arms and legs carry both, side by side.", was: 0.86, to: 1, see: WAYS, d: 1, t: 1, p: 1 },
      { ask: { q: "You stub your toe. Which fibres carry the pain to your brain?", a: ["Efferent", "Afferent"], right: 1, why: "Afferent arrives, efferent exits. Sensory nerves are afferent, and motor nerves are efferent." }, d: 0.6, t: 0.6, p: 0.6, see: WAYS, tags: [[[-0.03, 1.3, -0.04], "Afferent", 0, tellTag("arrives", 0.5, "efferent")], [[-0.019, 1.3, -0.04], "Efferent", 0, tellTag("efferent", 0.1, "Sensory")], [[-0.03, 1.3, -0.04], "Sensory", 0, tellTag("Sensory", 0.1, "motor")], [[-0.019, 1.3, -0.04], "Motor", 0, tellTag("motor", 0.1)]], tagsAfter: true },
    ] },
    { id: "auto", name: "What runs itself", beats: [
      { say: "Some of this you control. The **somatic|somatic-nervous-system** part moves your muscles, and brings the feelings you notice.", part: "som", hold: 1, see: auto },
      { say: "Some of it never asks you. The **autonomic|autonomic-nervous-system** part runs your heart, gut and glands.", part: "both", see: auto },
      { say: "It has two main divisions. The **sympathetic|sympathetic-nervous-system** one gets you ready for fight or flight.", part: "sym", see: auto },
      { say: "It leaves the cord between T1 and L2. Your heart speeds up, and your airways and pupils widen.", part: "symOut", hold: 0.9, see: auto, tags: [[inCord(T1, 1, 0), "T1", 0, tagged("T1", 0.1, "Your")], [inCord(L2, 1, 0), "L2", 0, tagged("L2", 0.1, "Your")], [HEART, "Heart", 1, tagged("heart", 0.1)], [[LUNG[0] + 0.03, LUNG[1] + 0.02, LUNG[2]], "Airways", 0, tagged("airways", 0.1)], [[EYE[0] + 0.006, EYE[1], EYE[2]], "Pupils", 0, tagged("pupils", 0.1)]] },
      { say: "The **parasympathetic|parasympathetic-nervous-system** one is for rest and digest. Most of it travels in this wandering nerve, the **vagus|vagus-nerve**.", part: "par", see: auto, tags: [[[0.02, 1.47, 0], "Vagus nerve", 0, tagged("vagus", 0.2)]] },
      { say: "Your heart slows down, and digestion picks up.", part: "parOut", see: auto },
      { ask: { q: "You nearly fall on the stairs, and your heart starts to pound. Which division sped it up?", a: ["Sympathetic", "Parasympathetic", "Somatic"], right: 0, why: "It’s the fight or flight one. The parasympathetic side will slow your heart again once you’ve calmed down." }, part: "ask", see: auto, tags: [[() => { const [x, y, z] = chain(1.27); return [x + 0.004, y, z]; }, "Sympathetic chain", 0, (st) => st.since > 1 && told(st, "parasympathetic") < 0], [[0.02, 1.47, 0], "Vagus nerve", 0, tellTag("parasympathetic", -0.3)]], tagsAfter: true },
    ] },
    { id: "words", name: "Inside and outside words", beats: [
      { say: "This is a slice across the spinal cord. The back of the body is nearest to you.", cut: "start", see: slice, tags: SIDES },
      { say: "**Grey matter** is mostly the bodies of nerve cells. **White matter** is mostly their long fibres, wrapped in fat.", cut: "matter", see: slice, tags: [[inCord(CUT, -0.5, -0.5), "Grey matter", 0, tagged("Grey", 0.1, "White")], [inCord(CUT, -0.75, 0.3), "White matter", 0, tagged("White")]] },
      { say: "Inside the centre, a bundle of fibres is called a **tract**. Outside, it’s a nerve.", cut: "tract", hold: 0.9, see: slice, tags: [[inCord(CUT, -0.75, 0.25), "Tract", 0, tagged("tract", 0.3, "Outside")], [() => w.bench.R.J, "Nerve", 0, tagged("Outside", -0.5)]] },
      { say: "Outside, a cluster of cell bodies is called a **ganglion**. Inside, it’s a **nucleus**.", cut: "cluster", hold: 1, see: slice, tags: [[() => w.bench.R.G, "Ganglion", 0, tagged("ganglion", 0.3, "Inside")], [inCord(CUT, -0.5, -0.45), "Nucleus", 0, tagged("nucleus", 0.4)]] },
      { say: "The basal ganglia, deep in the brain, break the rule. They’re inside, so they’re really nuclei.", see: deep, move: 2.4, tags: [[[0.022, 1.64, 0.012], "Basal ganglia", 0, tagged("basal", -0.3)]] },
      { ask: { q: "What do you call a bundle of fibres running up the spinal cord?", a: ["A nerve", "A tract", "A nucleus"], right: 1, why: "Inside the brain and cord it’s a tract. The same sort of bundle outside them is a nerve." }, see: slice, tags: [[inCord(CUT, -0.75, 0.25), "Tract", 0, (st) => st.since > 1.2 && told(st, "The same") < 0.2], [() => w.bench.R.J, "Nerve", 0, tellTag("outside", 0.1)]], tagsAfter: true },
      { say: "Now let’s go in, all the way down to a single cell.", see: dive, move: 2, hold: 1.6 },
    ] },
  ],
};
