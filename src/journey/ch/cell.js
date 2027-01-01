// Chapter 2: one nerve cell, how it fires, and how it hands the signal on.
import { CapsuleGeometry, CylinderGeometry, Float32BufferAttribute, Mesh, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cam, now, put, shot, tall, w } from "../stage.js";
import { DYE, lights } from "../rides.js";
import { hex, tissue } from "../gfx.js";
import { ease } from "../maths.js";
import { HALF, JOIN, RACE } from "../bench.js";
import { HAND } from "../world.js";
import { along, motor } from "../roads";
import { at3, between, bigCell, CELL, cellView, clampK, from, junction, keyed, mould, said, setOff, told, unseen, wave } from "../sets.js";
import { pushes, spikeUp } from "../toys.js";
import * as sound from "../sound.js";

const clock = (st, dt, k = "t") => (st.sc[k] = (st.sc[k] ?? 0) + dt);
const glide = (k) => { k = clampK(k); return k * k * k * (k * (6 * k - 15) + 10); };
const sway = (wide, speed = 0.2) => wide * Math.sin(now.clock * speed);
const SODIUM = hex("#5aa9ff"), POTASSIUM = hex("#c79bff"), COOL = hex("#8f8cff"), HOT = hex("#ffb36a");
/** The same as from, for the explanation after a question. */
const after = (st, word, secs = 0.8, early = 0.15) => ease((told(st, word) + early) / secs);
const dice = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- the big cell ---------- */
let routes;
/** The way in from the tip of each branch: along it, into the branch it grew from, and so on to the cell body. */
const ways = () => (routes ??= (() => {
  const g = w.first.push.geometry, p = g.getAttribute("position"), s = g.getAttribute("aS"), lines = [];
  for (let i = 0; i < p.count; i += 2) { if (!i || s.getX(i) < s.getX(i - 2)) lines.push([]); lines.at(-1).push([p.getX(i), p.getY(i), p.getZ(i)]); }
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), home = (l) => gap(l.at(-1), CELL) < 0.0016;
  const on = (l, deep = 0) => { if (home(l) || deep > 4) return l; let best = null, near = 9, k = 0; for (const m of lines) if (m !== l) m.forEach((q, i) => { const d = gap(q, l.at(-1)); if (d < near && i < m.length - 1) { near = d; best = m; k = i; } }); return best ? [...l, ...on(best, deep + 1).slice(k + 1)] : l; };
  return lines.map((l) => on(l)).filter((l) => l.length > 24 && gap(l[0], CELL) > 0.0028);
})());
/** A nudge on its way in along one branch, u from 0 to 1. Warm ones push the cell, and cool ones hold it back. */
const nudge = (i, u, dye, size = 0.00022) => { const r = ways()[i % ways().length]; if (u <= 0 || u >= 1) return; const at = (k) => r[Math.min(r.length - 1, Math.max(0, Math.floor(k * (r.length - 1))))], a = Math.min(1, u * 6) * Math.min(1, (1 - u) * 7), e = u * u * 0.4 + u * 0.6; w.over.add(...at(e), size, dye, a); for (let k = 0; k < 7; k++) w.dots.add(...at(e - k * 0.022), size * (2.6 - k * 0.24), dye, a * 0.55 * (1 - k / 8)); };
/** Nudges arriving all the time, so many at once. cool: how many of them hold it back, 0 to 1. */
const rain = (many, warmth, cool = 0, speed = 0.62) => { for (let i = 0; i < 9; i++) { const c = now.clock * speed * (0.8 + 0.4 * dice(i, 1)) + dice(i, 2), n = Math.floor(c); if (dice(n + i * 31, 3) > many) continue; const cold = dice(n + i * 17, 4) < cool; nudge(n * 7 + i * 5, c - n, cold ? COOL : HOT, cold ? 0.00024 : 0.00022 * warmth); } };
/** Charged atoms crossing the wall of the cell. way 1 is out, and -1 is in. */
const ions = (k, dye, way, seed, many = 46, speed = 0.3) => { if (k < 0.02) return; for (let i = 0; i < many; i++) { const t = dice(i, seed) * 6.283, z = dice(i, seed + 1) * 2 - 1, f = (now.clock * speed * (0.7 + 0.6 * dice(i, seed + 2)) + dice(i, seed + 3)) % 1, q = way > 0 ? f : 1 - f, far = 0.00085 + 0.0022 * (q * 0.6 + q * q * 0.4), s = Math.sqrt(1 - z * z); w.dots.add(CELL[0] + Math.cos(t) * s * far, CELL[1] + z * far * 1.15, CELL[2] + Math.sin(t) * s * far, 0.00019, dye, k * Math.sin(Math.PI * f) * 1.25); } };
/** A point a little way across the picture from another, so that a name can start at the edge of something. */
const X = new Vector3(), Y = new Vector3(), aside = (p, right, up = 0) => () => { X.set(1, 0, 0).applyQuaternion(cam.quaternion); Y.set(0, 1, 0).applyQuaternion(cam.quaternion); return [0, 1, 2].map((k) => p[k] + X.getComponent(k) * right + Y.getComponent(k) * up); };
const quiet = (ch = 0.1, spent = 0) => bigCell(ch + 0.03 * Math.sin(now.clock * 1.3), spent);
/** What it looks like as it goes off, so long after. */
const bang = (st, age) => {
  if (age === undefined || age < 0 || age > 4) return 1;
  setOff(age); now.flash = 0.2 * Math.exp(-age * 7); if (st.sc.banged !== st.sc.bang) { st.sc.banged = st.sc.bang; now.jolt = 0.8; }
  w.dots.add(...CELL, 0.0016 + 0.006 * (1 - Math.exp(-age * 5)), DYE.gold, 1.1 * Math.exp(-age * 4.5));
  // It spreads back up the branches too, as it does in life.
  const u = 1 - age / 0.55; if (u > 0) for (let i = 0; i < ways().length; i += 2) nudge(i, u, DYE.down, 0.00022);
  return 1 - 0.07 * Math.exp(-age * 3) * Math.min(1, age * 14);
};

const meet = (dt, st) => { const t = clock(st, dt); quiet(0.12); rain(0.35, 0.8); return cellView({ d: 0.0165 + 0.006 * Math.exp(-t * 0.3), az: 142 + 1.2 * t, el: 9 }); };
const branches = (dt, st) => { const t = clock(st, dt), k = from(st, "dendrites", 0.7, 0.4), go = from(st, "take", 0.6); quiet(0.12 + 0.12 * go); rain(0.25 + 0.75 * go, 1 + 0.25 * k); return cellView({ d: 0.0135 - 0.00012 * t, az: 142 + 1.2 * t, el: 18 }); };
const body = (dt, st) => { const t = clock(st, dt), k = from(st, "cell", 0.7, 0.3); quiet(0.15 + 0.5 * k); rain(0.8, 1); w.dots.add(...CELL, 0.0017, DYE.down, 0.35 * k * wave(4)); return cellView({ d: 0.0092, az: 146 + 1.2 * t, el: 8 }); };
/** The whole of its fibre as a line of light, from the top of the brain to the lower back. */
const trail = (k) => { if (k < 0.02) return; const n = 300; for (let i = 0; i <= n; i++) { const s = (i / n) * (HAND - 0.002), f = (((now.clock * 0.42 - s) / 0.22) % 1 + 1) % 1, p = Math.exp(-(1 - f) * 7); w.dots.add(...along(motor, s), (0.0064 + 0.003 * p) * (tall() ? 1 : 1.5), DYE.down, k * (0.34 + 0.5 * p)); } w.over.add(...CELL, 0.006, DYE.down, k * wave(4)); };
/** Down the axon, and then out, to see how far it goes. */
const axon = (dt, st) => {
  const t = clock(st, dt, "x"), k = said(st, "This"), out = glide((k + 0.2) / 3.4), see = ease((out - 0.5) / 0.3);
  if (out < 0.75) quiet(0.1); setOff(t - 1); w.mine.material.uniforms.uLit.value = 0.25 * ease((t - 0.6) / 0.8) * (1 - see);
  put("bones", { g: 0.34 * see }); put("cortex", { g: 0.3 * see }); put("cerebellum stem", { g: 0.35 * see }); put("cord", { g: 0.45 * see }); trail(see);
  return between(cellView({ d: 0.0165 - 0.0006 * t, az: 148, el: 2 }), shot([0, 1.395, -0.02], tall() ? 0.66 : 1, 168, 4, { fog: 0.1, tall: 1.42 }), out);
};
/** Once it's answered: down to the cone, then everything that arrives adds up there, and the signal sets off from it. */
const summit = (dt, st) => {
  const a = st.answered ? glide((st.since - 0.3) / 2.6) : 0, sum = after(st, "the total", 1.6), age = told(st, "fires"), gone = age > 0 ? Math.exp(-age * 1.6) : 0, p = along(motor, 0.0016);
  bigCell(0.16 + 0.03 * Math.sin(now.clock * 1.3) + 0.75 * sum * (age > 0 ? gone : 1), 1.1 * gone * (age > 0 ? 1 : 0)); rain(0.6 + 0.4 * sum, 1 + 0.2 * sum, 0, 0.62 + 0.3 * sum);
  if (a) { const k = a * wave(5) * (1 + 0.5 * sum * (age > 0 ? gone : 1)); w.over.add(...p, 0.00038, DYE.gold, k); w.dots.add(...p, 0.0012 + 0.0005 * sum, DYE.gold, 0.75 * k); lights.lamp(p, DYE.gold, 0.0013, 1.1 * a); }
  if (age > 0 && age < 4) { st.sc.bang = "sum"; const s = 0.0016 + age * 0.0042; if (st.sc.banged !== "sum") { st.sc.banged = "sum"; now.jolt = 0.6; sound.play("fire"); } now.flash = 0.14 * Math.exp(-age * 7); w.mine.material.uniforms.uAt.value = s; lights.spark(along(motor, s), 0.0009, DYE.down, (x) => (s - x < 0.0016 ? null : along(motor, s - x))); lights.lamp(along(motor, s), DYE.down, 0.003, 1); }
  const t = Math.max(0, st.since ?? 0), low = glide((age + 0.2) / 3.4);
  return between(between(cellView({ d: 0.0135, az: 152 + sway(4), el: 8 }), shot(at3(CELL, -0.0001, -0.0012, 0), 0.0062, 152 + sway(4), 4, { fog: 22, close: 0.003, fov: 50, tall: 1.35 }), a), shot(at3(CELL, -0.0003, -0.0026, 0), 0.0094, 158, 2, { fog: 22, close: 0.003, fov: 50, tall: 1.35 }), low);
};
const rest = (dt, st) => {
  const t = clock(st, dt), leak = st.b.leak, out = leak ? from(st, "potassium", 0.8) : 0, pump = leak ? from(st, "Pumps", 0.8) : 0;
  quiet(0.02); w.dots.add(...CELL, 0.0015, COOL, 0.3 * wave(1.6)); ions(out * (1 - 0.35 * pump), POTASSIUM, 1, 5); ions(pump * 0.8, POTASSIUM, -1, 11, 26); ions(pump * 0.8, SODIUM, 1, 21, 34);
  return cellView({ d: 0.0086 - 0.00007 * t, az: 158 + 1.1 * t, el: 5 });
};
const nudged = (dt, st) => { const t = clock(st, dt), hot = from(st, "push", 0.5, 0.3), cold = from(st, "others", 0.5, 0.2); quiet(0.1 + 0.3 * hot * (1 - 0.8 * cold)); rain(0.6 + 0.4 * hot, 1 + 0.3 * hot, cold * 0.85); return cellView({ d: 0.0138, az: 150 + sway(6), el: 14, fog: 20 }); };
/** You, pushing. Every press sends a nudge in along a branch. */
const yours = (dt, st) => {
  const L = (st.sc.sent ??= []), age = st.fired === undefined ? undefined : st.age - st.fired; if (st.fired !== undefined) st.sc.bang = st.fired;
  for (const [n, cold] of [["pushN", 0], ["hushN", 1]]) { const k = st[n] ?? 0; if ((st.sc[n] ?? 0) !== k) { st.sc[n] = k; for (let j = 0; j < 2; j++) L.push({ i: k * 5 + j * 3 + cold, t: -0.05 * j, cold }); } }
  for (const x of L) { x.t += dt; nudge(x.i, x.t / 0.6, x.cold ? COOL : HOT, 0.00034); } while (L.length && L[0].t > 0.7) L.shift();
  bigCell(Math.min(1, (st.warm ?? 0) * 1.1), age === undefined ? 0 : 1.2 * Math.exp(-age * 1.6)); const k = bang(st, age); if (st.warm > 0.3 && !(age < 1)) w.dots.add(...CELL, 0.0017, DYE.down, 0.55 * st.warm);
  return cellView({ d: 0.0142 * k, az: 150 + sway(4), el: 9 });
};
/** The same spike twice: once after a few pushes, and once after a great many. */
const allSame = (dt, st) => {
  let ch = 0.1, spent = 0, k = 1; [[0.1, 4, 1], [2.7, 16, 2]].forEach(([t0, many, n]) => { const t = st.age - t0, age = t - 0.75; if (t < 0 || (n === 1 && st.age > 2.7)) return; for (let i = 0; i < many; i++) nudge(i * 3 + n, (t - dice(i, 6) * 0.2) / 0.6, HOT, 0.00024); ch = age < 0 ? ease(t / 0.75) : 0.1; if (age >= 0) { st.sc.bang = n; spent = 1.2 * Math.exp(-age * 1.6); k = bang(st, age); } });
  bigCell(ch, spent); return cellView({ d: 0.0142 * k, az: 150 + sway(4), el: 9 });
};
const wall = (dt, st) => {
  const t = clock(st, dt, "w"), ms = st.b.run[0] + (st.b.run[1] - st.b.run[0]) * Math.min(1, st.k * 1.08);
  bigCell(Math.min(1, st.warm ?? 0), 0.5 * Math.exp(-(((ms - 0.55) / 0.3) ** 2))); ions(st.b.ion === "in" ? 1 : 0, SODIUM, -1, 31, 70, 0.7); ions(st.b.ion === "out" ? 1 : st.b.ion === "last" ? 0.6 * (1 - st.k) : 0, POTASSIUM, 1, 41, 70, 0.6);
  return shot(at3(CELL, 0, -0.0006, 0), 0.0098, 158 + 0.5 * t, 6, { fog: 30, close: 0.004, fov: 50, tall: 1.35 });
};
/** Once it's answered: it fires, and nothing that arrives can set it off again until it has reset. Then the same again, so that you can see the limit. */
const again = (dt, st) => {
  if (!st.answered) { quiet(0.1); rain(0.4, 0.9); return cellView({ d: 0.0132, az: 154 + sway(5), el: 8 }); }
  const one = told(st, "That"), two = told(st, "limit"), n = one < 0 ? 0 : two < 0 ? 1 : 2, t = n === 2 ? two : one, late = n === 2 ? Math.floor(t / 4) : 0, age = n ? t - late * 4 : undefined, stop = n === 1 ? t - two : 4, busy = n && age > 0.45 && age < stop - 0.7;
  st.sc.bang = n + late; st.reset = busy; bigCell(n ? ease((age - stop + 0.7) / 0.65) : 0.3 + 0.5 * ease((st.since - 0.6) / 1.2), n ? 1.2 * Math.exp(-age * 1.6) : 0); const k = n ? bang(st, age) : 1; if (!n || busy || age > stop - 0.7) rain(1, 1.1, 0, 0.9);
  return between(cellView({ d: 0.0132 * k, az: 154 + sway(5), el: 8 }), shot(at3(CELL, -0.0003, -0.0014, 0), 0.0112 * k, 160 + 1.1 * st.since, 5, { fog: 22, close: 0.004, fov: 50, tall: 1.35 }), glide((st.since - 0.3) / 4));
};

/* ---------- a race along two fibres ---------- */
const [RX, RY] = RACE, X0 = RX - HALF, LONG = HALF * 2, TOP = RY + 0.0125, LOW = RY + 0.0035, NODE = 0.0085, RUN = 3.3;
const spark = (x, y, size, dye, back = 0) => lights.spark([x, y, 0], size, dye, (d) => (x - d < X0 - back ? null : [x - d, y, 0]));
/** How far a signal that leaps from gap to gap has got, 0 to 1. */
const leaps = (q, n = 8) => { const a = clampK(q) * n, i = Math.min(n - 1, Math.floor(a)), f = a - i; return [(i + f * 0.25 + 0.75 * f ** 3 * (f * (6 * f - 15) + 10)) / n, i, f]; };
/** On a phone the fibres climb across the picture, so that the whole race fits. */
const leanTo = (k) => (tall() ? { up: [0.74 * k, 1 - 0.33 * k, 0] } : {});
const pairView = () => tall() ? shot([RX - 0.0012, RY + 0.0055, 0], 0.088, -30 + sway(3), 15, { fog: 2.4, tall: 1.34, close: 0.004, ...leanTo(1) }) : shot([RX + 0.001, RY + 0.0045, 0], 0.068, -24 + sway(3), 14, { fog: 2.4, close: 0.004 });
/** To scale: the wrapped one is done while the bare one has hardly moved. In the explanation it's pain, and the sharp one is only about ten times as fast. */
const race = (dt, st) => {
  const t = clock(st, dt, "r"), ache = st.b.ask && st.answered; if (st.b.first) unseen(); put("axonFast wrapFast axonSlow", { s: 1 });
  const a = ache ? told(st, "Sharp") : st.sc.from === undefined || st.b.ask ? -1 : st.sc.age - st.sc.from, dye = ache ? DYE.pain : DYE.gold, run = ache ? 0.85 : RUN, slow = clampK(a / run / (ache ? 10 : 40)), sx = X0 + 0.0022 + slow * (LONG - 0.0022);
  if (a >= 0) {
    const [f, i] = leaps(a / run), x = X0 + f * LONG, done = clampK((a - run) * 3);
    if (done < 1) { if (st.sc.hop !== i) { st.sc.hop = i; if (!ache) sound.play("hop", i); } spark(x, TOP, 0.0021, dye); lights.lamp([x, TOP, 0.003], dye, 0.009, 1.1 * (1 - done)); }
    if (done > 0) { const g = Math.exp(-(a - run) * (ache ? 0.8 : 1.6)); w.over.add(X0 + LONG, TOP, 0, 0.002 + 0.006 * (1 - g), dye, g); w.dots.add(X0 + LONG, TOP, 0, 0.006 + 0.012 * (1 - g), dye, g * 0.7); }
    const there = ache ? clampK((a - run * 10) * 2) : 0; spark(sx, LOW, 0.0017, dye); w.dots.add(sx, LOW, 0, 0.0045 + 0.006 * there, dye, 0.5 * wave(5)); if (ache && done >= 1) lights.lamp([sx, LOW, 0.003], dye, 0.008, 0.8);
    if (ache) { put("axonSlow", { glow: 0.3 * ease(a), dye: "#2fd08a" }); put("axonFast wrapFast", { glow: 0.34 * ease(a / 0.4) * Math.exp(-Math.max(0, a - 1.4) * 0.5), dye: "#2fd08a" }); }
  }
  const b = st.b.first ? glide(t / 4.5) : 1, view = between(shot([RX - 0.006, RY + 0.007, 0], 0.046, -44, 12, { fog: 2.4, tall: 1.34, close: 0.004, ...leanTo(0.8) }), pairView(), b);
  // Both are in view for the sharp one. Then it keeps the ache company.
  return ache ? between(view, shot([RX - 0.001 + 0.006 * slow, RY + 0.0062, 0], tall() ? 0.08 : 0.06, -25 + 4 * slow, 17, { fog: 2.4, tall: 1.34, close: 0.004, ...leanTo(0.95) }), glide((told(st, "The ache") + 1) / 5)) : view;
};
/** Close to the gaps, with the signal made again at each one. */
const gaps = (dt, st) => {
  const t = clock(st, dt, "n"); put("axonFast wrapFast", { s: 1 }); const c = t / 1.05, i = Math.floor(c) % 4, f = c - Math.floor(c), e = f < 0.45 ? 0 : glide((f - 0.45) / 0.55), x = RX + (i - 2 + e) * NODE + 0.0002, flare = Math.exp(-f * 4.5);
  if (st.sc.hop !== Math.floor(c)) { st.sc.hop = Math.floor(c); sound.play("hop", i, 0.5); }
  const at = [RX + (i - 2) * NODE, TOP, 0]; w.over.add(...at, 0.0011 + 0.0008 * flare, DYE.gold, flare); w.dots.add(...at, 0.0028 + 0.0035 * (1 - flare), DYE.gold, 0.9 * flare); spark(x, TOP, 0.0009, DYE.gold); lights.lamp([x, TOP, 0.002], DYE.gold, 0.005, 1);
  return shot([RX + 0.0004, TOP - 0.001, 0], 0.033, -24 + sway(5), 16, { fog: 4, tall: 1.34, close: 0.003, ...leanTo(0.85) });
};

/** A part made for this chapter, the first time it's wanted. */
const extra = (name, geo, col, rim, o = {}) => {
  const none = () => ({ s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }), p = { name, side: 0, now: none(), want: none(), dye: hex(rim), base: { near: 0.001, keep: 1.35 }, near: 0.001, keep: 1.35, half: 0, cut: 9, only: 0 };
  for (const glass of [false, true]) { const m = new Mesh(geo, tissue(col, rim, { near: 0.001, ...o, glass })); m.frustumCulled = false; m.renderOrder = glass ? 2 : 0; m.visible = false; m.userData.part = name; w.scene.add(m); p[glass ? "glass" : "solid"] = m; } w.parts[name] = p;
};

/* ---------- the gap between two cells ---------- */
const [JX, JY, JZ] = JOIN;
/** Channels that let calcium in, round the lower edge of the swelling, where it faces the gap. */
const DOORS = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283 + 0.26; return [JX + Math.cos(a) * 0.0046, JY + 0.00132, JZ + Math.sin(a) * 0.0046, a]; }), DOOR = DOORS[1];
const doors = (o) => {
  if (!w.parts.doors) { // Made the first time they're wanted.
    const geo = mergeGeometries(DOORS.flatMap(([x, y, z, a]) => [-1, 1].map((m) => { const g = new CapsuleGeometry(0.00013, 0.00036, 4, 10); g.translate(0, 0, m * 0.00019); g.rotateZ(-0.45); g.rotateY(-a); g.translate(x, y, z); return g; }))); geo.setAttribute("aFold", new Float32BufferAttribute(new Float32Array(geo.getAttribute("position").count).fill(1), 1));
    extra("doors", geo, "#4f86c8", "#a8d4ff");
  }
  put("doors", o);
};
/** Calcium: soft points waiting in the fluid outside, then drifting in through the channels and up among the sacs. on: how far through the line's moment it is, 0 to 1. */
const calcium = (wait, on, fade) => {
  const c = now.clock; for (let i = 0; i < 84; i++) {
    const d = DOORS[(i * 5) % 12], a = d[3] + (dice(i, 51) - 0.5) * 0.34, h = dice(i, 52), q = clampK((on - h * 0.7) / 0.3), wob = 0.00016 * Math.sin(c * 1.3 + i * 2), far = 0.0066 + 0.0032 * dice(i, 53), top = JY + 0.0006 + 0.0034 * dice(i, 54);
    // Outside, at the mouth of a channel, just through it, and then in among the sacs.
    const P = [[far, top], [0.0051, JY + 0.00085], [0.0041, JY + 0.0018], [0.0008 + 0.0029 * dice(i, 55), JY + 0.0019 + 0.0016 * dice(i, 56)]], u = q * 3, k = Math.min(2, Math.floor(u)), e = ease(u - k), r = P[k][0] + (P[k + 1][0] - P[k][0]) * (k ? u - k : e), y = P[k][1] + (P[k + 1][1] - P[k][1]) * (k ? u - k : e), b = a + (d[3] - a) * clampK(u);
    const near = Math.exp(-(((u - 1.4) / 0.5) ** 2)), s = (wait * (q > 0 ? 1 : 0.6) + 0.5 * near) * (1 - fade);
    if (s > 0.02) w.dots.add(JX + Math.cos(b) * r + wob, y + wob, JZ + Math.sin(b) * r, 0.00056 + 0.00016 * near, CALCIUM, s * (1 - 0.42 * clampK(u - 2)));
  }
};
const CALCIUM = hex("#62b4ff");
/** One continuous shot, in from the axon to the gap. Each line says which moments it runs between, or what happens at which word. */
const synapse = (dt, st) => {
  const { ks, ask } = st.b, t = clock(st, dt, "j"); unseen(); let k = ks[0] + (ks[1] - ks[0]) * clampK(st.k * 1.06), on = 0;
  if (ask) k = keyed(told, st, [[0, 0], ["Calcium", 0.72], ["spike", 1.3], ["sacs", 1.75], ["neurotransmitter", 2.5], [(st.T ?? 9) - 0.4, 2.95]]);
  else if (st.b.ca) k = keyed(said, st, [[0, 1], ["cue", 1.72], ["gap", 2.6], [st.T ?? 9, 2.9]]);
  const ca = ask || st.b.ca; on = ask ? clampK((told(st, "Calcium") + 0.1) / 3) : st.b.ca ? clampK((said(st, "Calcium") + 0.2) / 2.8) : ks[0] < 1 ? 0 : 1;
  junction(k, { ions: 1 }); doors({ s: 1, glow: ca ? 0.85 * ease(on * 5) * (1 - ease((k - 2) / 0.5)) : 0, dye: "#8ccaff" });
  const shown = ask && !st.answered ? 0 : ask ? ease(st.since / 1.2) : ks[1] ? st.b.ca ? 1 : k < 1 ? 0.8 * glide((k - 0.35) / 0.6) : 0 : 0; if (shown || ca) calcium(0.62 * shown, on, ease((k - 2.2) / 0.6));
  if (st.b.lands) { const hot = from(st, "Glutamate", 0.6), cold = from(st, "GABA", 0.7); put("catcher", { glow: 0.75 * hot * (1 - cold) + 0.5 * cold, dye: cold > 0.05 ? "#5b70ff" : "#ff8a3c" }); put("locks", { glow: 0.9, dye: cold > 0.05 ? "#b9b4ff" : "#ffd27a" }); }
  if (ask) put("catcher locks", { glow: 0 });
  const A = shot([JX, JY + 0.006, JZ], 0.034, 0, 2, { fog: 3, close: 0.004, tall: 1.34 }), B = shot([JX, JY + 0.0022, JZ], 0.027, 10, 8, { fog: 3, close: 0.004, tall: 1.34 }), C = shot([JX, JY + 0.0002, JZ], 0.0205, 24, 13, { fog: 3, close: 0.004, tall: 1.34 }), N = shot([JX + 0.0002, JY + 0.0016, JZ], 0.0215, 16, 5, { fog: 3, close: 0.004, tall: 1.34 });
  if (ask) { const since = st.answered ? st.since : 0; return between(between(shot([JX, JY + 0.0016, JZ], 0.029, 10 + sway(3), 8, { fog: 3, close: 0.004, tall: 1.34 }), N, glide((since - 0.4) / 3)), C, 0.8 * glide((told(st, "sacs") + 0.4) / 3)); }
  const a = ks[1] ? 1 : glide(t / 5), b = glide((k - 1.2) / 1.5) * (1 - 0.8 * glide((k - 4) / 0.9)), close = st.b.ca ? glide(st.age / 2.2) * (1 - glide((k - 1.7) / 1.1)) : 0; return between(between(between(A, B, a), C, b), N, close);
};
const OUT = [[DOOR[0] + 0.0004, DOOR[1] - 0.0003, DOOR[2] + 0.0004], "Calcium"];

/* ---------- the cells that help ---------- */
const ONE = [RX - HALF + NODE * 3.5, RY + 0.0125, 0], OLI = [RX + 0.0005, RY - 0.0108, 0.0085];
const both = () => tall() ? shot([RX - 0.0008, RY + 0.0005, 0.002], 0.066, -20 + sway(4), 12, { fog: 2, tall: 1.34, close: 0.004, ...leanTo(0.62) }) : shot([RX - 0.0045, RY - 0.0015, 0.001], 0.068, -20 + sway(4), 10, { fog: 2, close: 0.004 });
/** A crushed fibre. Beyond the crush the fibre and its myelin break down along their whole length, but the tube of Schwann cells stays, and the fibre grows back down it with new, thinner myelin well behind. at: seconds since the crush. grow: seconds since it set off again, and long: how many it has. */
const CRUSH = X0 + NODE * 3;
const regrow = (at, grow, long) => {
  if (!w.parts.farAxon) {
    const end = X0 + LONG, g = new CylinderGeometry(0.00205, 0.00205, end - CRUSH, 40, 1, true); g.rotateZ(Math.PI / 2); g.translate((CRUSH + end) / 2, TOP, 0); g.setAttribute("aFold", new Float32BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(1), 1));
    extra("tube", g, "#2f8f84", "#7fe8da", { clear: 0.05 }); extra("farAxon", w.parts.axonFast.solid.geometry, "#c99a45", "#ffe08a"); extra("farWrap", w.parts.wrapFast.solid.geometry, "#f2dcba", "#fff0d8"); extra("newWrap", w.parts.wrapFast.solid.geometry, "#f2dcba", "#fff0d8");
  }
  const c = now.clock, gone = at > 0.25, tip = CRUSH + (X0 + LONG * 1.04 - CRUSH) * clampK(grow / long), coat = CRUSH + Math.max(0, grow - 1.7) * (LONG / long) * 0.6;
  // The near half stays as it was. The far half is a copy, so that it can fade all at once.
  mould("wrapFast", { till: CRUSH }); mould("axonFast", { till: grow > 0 ? tip : CRUSH }); mould("farWrap farAxon", { from: CRUSH });
  if (!gone) { put("farWrap farAxon", { s: 1 }); w.parts.farWrap.now.s = w.parts.farAxon.now.s = 1; } put("tube", { g: gone ? 1 : 0, glow: 0.3 + 0.06 * Math.sin(c * 2), dye: "#5fe0cf" });
  if (grow > 1.7) { put("newWrap", { s: 1 }); } mould("newWrap", { swell: -0.00075, till: coat });
  // Squeezed from both sides, and a flash.
  if (at < 0.3) for (const m of [1, -1]) { const y = TOP + m * (0.0016 + 0.0065 * (1 - ease((at + 0.45) / 0.7))); for (let i = -2; i < 3; i++) w.over.add(CRUSH + i * 0.0003, y + m * Math.abs(i) * 0.0005, 0.001, 0.0011, DYE.out, 0.75 * ease((at + 0.5) / 0.3)); }
  if (at > 0.15) { const a = at - 0.15, f = Math.exp(-a * 2.4); w.over.add(CRUSH, TOP, 0.002, 0.003 + 0.006 * (1 - f), DYE.out, 1.1 * f); w.dots.add(CRUSH, TOP, 0.002, 0.006, DYE.out, 0.8 * f + (grow > 0 ? 0 : 0.28 * wave(4))); lights.lamp([CRUSH, TOP, 0.003], DYE.out, 0.007, 1.2 * f); if (a < 0.4) now.jolt = Math.max(now.jolt, 0.35 * (a < 0.05)); }
  if (grow > 0 && tip < X0 + LONG) { w.over.add(tip, TOP, 0, 0.0011, DYE.gold, 0.95); w.dots.add(tip, TOP, 0, 0.0042, DYE.gold, 0.7 * wave(6)); lights.lamp([tip, TOP + 0.001, 0.003], DYE.gold, 0.006, 1); for (let i = 0; i < 5; i++) { const a = i * 1.3 + c * 0.7; w.dots.add(tip + 0.0008 + 0.0005 * Math.sin(c * 3 + i), TOP + Math.cos(a) * 0.0007, Math.sin(a) * 0.0007, 0.0007, DYE.gold, 0.8); } }
};
/** The layers of the wrapping, from none to full. */
const wrapped = (k) => { mould("wrapFast", { swell: -0.00135 * (1 - k) }); mould("wrapBrain", { swell: -0.00095 * (1 - k) }); mould("schwann", { swell: 0.0004 * (1 - k) }); return ease(k * 5); };
const helpers = (dt, st) => {
  const t = clock(st, dt, "h"), b = st.b, c = now.clock; put("axonFast schwann axonBrain oligo wrapFast wrapBrain", { s: 1 }); let view = both();
  if (b.who === "all") {
    // Bare fibres first. Then the helpers come in, the two kinds light one after the other, and the myelin thickens round each fibre.
    unseen(); const come = from(st, "Glial", 1, 0.3), two = from(st, "two kinds", 0.6, 0.2), next = ease((said(st, "two kinds") - 0.6) / 0.6), grow = ease((said(st, "make the") + 0.3) / 2.2), s = come * wrapped(0.34 * come + 0.66 * grow), rim = Math.sin(Math.PI * Math.min(1, grow * 0.9));
    put("schwann", { s: come, glow: 0.95 * Math.max(come * (1 - ease((said(st, "Glial") - 0.9) / 0.6)) * 0.7, two * (1 - 0.35 * next)), dye: "#5fe0cf" }); put("oligo", { s: come, glow: 0.9 * Math.max(come * (1 - ease((said(st, "Glial") - 0.9) / 0.6)) * 0.7, next), dye: "#b98cff" });
    put("wrapFast", { s, glow: 0.6 * rim, dye: "#5fe0cf" }); put("wrapBrain", { s, glow: 0.6 * rim, dye: "#c9a4ff" });
    for (const [y, z, n] of [[0.0125, 0, 0.1], [-0.0065, 0.002, 0.45], [-0.0105, -0.002, 0.8], [-0.0145, 0.002, 0.25]]) { const f = (c * 0.2 + n) % 1, x = X0 + f * LONG, q = Math.sin(Math.PI * f) * (1 - 0.5 * grow); w.over.add(x, RY + y, z, 0.0013, DYE.gold, q); for (let i = 0; i < 6; i++) w.dots.add(x - i * 0.0008, RY + y, z, 0.0026 - 0.0003 * i, DYE.gold, 0.5 * q * (1 - i / 7)); }
    view = between(tall() ? shot([RX - 0.0008, RY + 0.0005, 0.002], 0.06, -30, 14, { fog: 2, tall: 1.34, close: 0.004, ...leanTo(0.62) }) : shot([RX - 0.0035, RY - 0.0015, 0.001], 0.062, -32, 12, { fog: 2, close: 0.004 }), view, glide(t / 7));
  }
  if (b.who === "schwann") { const k = from(st, "Schwann", 0.7, 0.4); put("schwann wrapFast", { glow: 0.95 * k * wave(), dye: "#5fe0cf", spot: [...ONE, 0.0044] }); view = shot([ONE[0], ONE[1], 0], 0.03, -22 + sway(4), 14, { fog: 4, tall: 1.34, close: 0.004, ...leanTo(0.5) }); }
  // Further up and back, clear of the question.
  if (b.ask) view = tall() ? shot([RX + 0.0008, RY - 0.0035, 0.002], 0.076, -20 + sway(4), 12, { fog: 2, tall: 1.34, close: 0.004, ...leanTo(0.5) }) : shot([RX - 0.0035, RY - 0.0045, 0.001], 0.08, -20 + sway(4), 10, { fog: 2, close: 0.004 });
  const near = () => shot([OLI[0] - 0.0005, OLI[1] + 0.0004, 0.003], 0.04, 8 + sway(6), 9, { fog: 3, tall: 1.34, close: 0.004, ...leanTo(0.5) });
  if (b.who === "oligo") { const k = from(st, "oligodendrocyte", 0.7, 0.4), r = from(st, "several", 1, 0.6); put("oligo", { glow: 0.9 * k * wave(), dye: "#b98cff" }); put("wrapBrain", { glow: 0.6 * r * wave(), dye: "#c9a4ff", spot: [...OLI, 0.0125] }); view = near(); }
  if (b.ask && st.answered) {
    // The one that made it, while the answer is fresh. Then out in the body: a fibre is crushed, and the Schwann cells lead it home.
    const k = ease((st.since - 0.3) / 0.7) * (1 - after(st, "Schwann", 1, -0.9)), sch = after(st, "Schwann", 0.8, 0.1), off = 1 - after(st, "Schwann", 1, -1.6), cut = told(st, "They"), grow = told(st, "guide") - 1;
    put("axonBrain", { s: off }); put("oligo", { s: off, glow: 0.95 * k * wave(), dye: "#b98cff" }); put("wrapBrain", { s: off, glow: 0.6 * k * wave(), dye: "#c9a4ff", spot: [...OLI, 0.0125] });
    put("schwann", { glow: sch * (cut > 0 ? 0.45 : 0.8) * wave(), dye: "#5fe0cf" });
    if (cut > -0.5) regrow(cut, grow, Math.max(3, grow - told(st, "recover") + 0.8));
    view = between(between(view, near(), glide((st.since - 0.3) / 2)), shot([RX - 0.001, TOP + 0.0004, 0], tall() ? 0.07 : 0.056, -24 + sway(4), 15, { fog: 2.4, tall: 1.34, close: 0.004, ...leanTo(0.95) }), glide((told(st, "Schwann") - 0.5) / 2.6));
  }
  return view;
};

const TALL = innerWidth < innerHeight ? 1 : 0, OVER = TALL ? [RX + 0.0015, TOP + 0.0024, 0] : [RX - 0.002, TOP + 0.0044, 0];
const tagged = (word, early = 0.1, until) => (st) => said(st, word) > -early && (!until || said(st, until) < 0.1);
/** A place on a branch that stands clear of the rest, for its name. */
const dendrite = () => { const r = ways()[PICK % ways().length]; return aside(r[Math.floor(r.length * (tall() ? 0.68 : 0.78))], 0.0004)(); }, PICK = 3;
export default {
  id: "cell", name: "One nerve cell",
  scenes: [
    { id: "shape", name: "Meet the cell", beats: [
      { say: "You’re inside the outer layer of the brain, beside one of its giant nerve cells. It’s drawn far bigger than life.", see: meet },
      { say: "These branches are **dendrites|dendrite**. They take signals in.", see: branches, hold: 1, tags: [[() => dendrite(), "Dendrites", 0, tagged("dendrites", 0.3)]] },
      { say: "They meet at the **cell body**.", see: body, hold: 1, tags: [[aside(CELL, -0.00092, 0.0008), "Cell body", 1, tagged("cell", 0.3)]] },
      { say: "One long fibre, the **axon**, carries the answer away. This one runs most of the way down your back.", see: axon, hold: 1, tags: [[along(motor, 0.0052), "Axon", 0, tagged("axon", 0.3, "This")]] },
      { ask: { q: "Everything coming in gets added up at one spot, where a new signal sets off. Where is it?", a: ["The dendrites", "The axon hillock", "The far end of the axon"], right: 1, why: "It’s the cone where the axon leaves the cell body. If the total reaches the threshold, the cell fires there, or just beyond." }, see: summit, tags: [[along(motor, 0.0016), "Axon hillock", 0, (st) => st.since > 1.6]], tagsAfter: true },
    ] },
    { id: "rest", name: "Charged and waiting", beats: [
      { say: "Even when it’s quiet, the cell is charged like a battery. The inside sits at about −70 millivolts. That’s its **resting potential|resting-membrane-potential**.", see: rest, tags: [[aside(CELL, -0.0006, 0), "−70 mV", 0, tagged("inside", 0.1)]] },
      { say: "That’s mostly because a little potassium keeps leaking out. Pumps in its wall keep the balance steady.", leak: 1, see: rest, tags: [[aside(CELL, 0.00155, 0.0012), "Potassium", 0, tagged("potassium", 0, "Pumps")]] },
    ] },
    { id: "fire", name: "Push it until it fires", beats: [
      { say: "Other cells are forever nudging this one. Some push it towards firing, and others hold it back.", see: nudged, hold: 1.2 },
      { say: "Now you be the other cells. Push it until it fires.", toy: pushes, see: yours },
      { say: "However hard you push, the spike is always the same size. It’s all or nothing.", see: allSame, hold: 0.6 },
    ] },
    { id: "spike", name: "One spike, slowed down", beats: [
      { say: "That spike is called an **action potential**. It takes a few thousandths of a second, so here it is very slowly.", show: spikeUp, run: [0, 0.1], see: wall },
      { say: "Sodium rushes in, and the inside turns positive for a moment. That’s **depolarisation**.", show: spikeUp, run: [0.05, 0.6], ion: "in", see: wall },
      { say: "Then potassium flows out, and it turns negative again. That’s **repolarisation**.", show: spikeUp, run: [0.62, 1.5], ion: "out", see: wall },
      { say: "It dips a little too low, then settles back to rest. The dip is called **hyperpolarisation**.", show: spikeUp, run: [1.55, 4.6], ion: "last", see: wall },
      { ask: { q: "Why can’t the cell fire again straight away?", a: ["Its sodium channels need to reset", "It has run out of neurotransmitter", "The myelin has to grow back"], right: 0, why: "That gap is the **refractory period**. It puts a limit on how fast a nerve can fire." }, see: again, tags: [[along(motor, 0.0022), "Still resetting", 0, (st) => st.reset]], tagsAfter: true },
    ] },
    { id: "race", name: "A race down two fibres", beats: [
      { say: "Here are two fibres, side by side. The top one is wrapped in **myelin**. The one below is bare.", first: 1, see: race, tags: [[OVER, "Wrapped", TALL, tagged("top", 0.1)], [[RX - 0.004, LOW - 0.0008, 0], "Bare", 0, tagged("below", 0.1)]] },
      { say: "Now watch them race.", hold: 4.4, start: (st) => { st.sc.from = st.sc.age + 1.2; }, see: race },
      { say: "In the wrapped one, the signal is made afresh at each gap, so it seems to jump along. Each gap is a **node of Ranvier**.", see: gaps, tags: [[[RX, TOP + 0.0009, 0], "Node of Ranvier", 0, tagged("node", 0.3)]] },
      { say: "That race was to scale. The fastest wrapped fibres reach 70 to 100 metres a second. Bare ones manage 2 at best.", start: (st) => { st.sc.from = st.sc.age + 2; }, see: race, tags: [[OVER, "70 to 100 m/s", TALL, tagged("70", 0.3)], [[RX - 0.004, LOW - 0.0008, 0], "2 m/s", 0, tagged("Bare", 0.1)]] },
      { ask: { q: "You stub your toe. There’s a sharp pain, and then a dull ache. Why the wait?", a: ["Its fibres have no myelin", "The ache starts later, in the brain", "The ache has further to go"], right: 0, why: "Sharp pain comes in quick, wrapped fibres. The ache comes in bare **C fibres**, at 2 metres a second or less." }, see: race, tags: [[OVER, "Sharp pain", TALL], [[RX - 0.004, LOW - 0.0008, 0], "Dull ache"]], tagsAfter: true },
    ] },
    { id: "junction", name: "Handing it on", beats: [
      { say: "At the far end of the axon, the signal meets a tiny gap. This is a **synapse**, cut open so that you can see in.", ks: [0, 0], see: synapse, tags: [[[JX + 0.0035, JY + 0.0001, JZ + 0.004], "Synapse", 0, tagged("synapse", 0.3)]] },
      { say: "The spike arrives. Tiny sacs full of **neurotransmitter** are waiting.", ks: [0, 1], see: synapse },
      { say: "Calcium flows in, and that’s the cue for the sacs to empty into the gap.", ks: [1, 2.9], ca: 1, hold: 1, see: synapse, tags: [[...OUT, 0, tagged("Calcium", 0, "sacs")]] },
      { say: "The chemical lands on the next cell. **Glutamate** mostly pushes that cell to fire, and **GABA** holds it back.", ks: [2.9, 4], lands: 1, hold: 1.3, see: synapse },
      { say: "Then it’s cleared away, so that the next message can be heard.", ks: [4, 4.99], see: synapse },
      { ask: { q: "What has to flow into the end of the axon before the sacs will empty?", a: ["Potassium", "Calcium", "Chloride"], right: 1, why: "Calcium flows in when the spike arrives, and the sacs release their neurotransmitter." }, ks: [0, 2.9], see: synapse, tags: [[...OUT, 0, (st) => told(st, "Calcium") > -0.1 && told(st, "release") < 0]], tagsAfter: true },
    ] },
    { id: "helpers", name: "The cells that help", beats: [
      { say: "Nerve cells don’t manage alone. **Glial cells|glial-cell** look after them, and two kinds make the myelin.", hold: 1.5, who: "all", see: helpers },
      { say: "Out in the body, each **Schwann cell** wraps part of one axon.", who: "schwann", hold: 0.8, move: 2.2, see: (dt, st) => helpers(dt, st), tags: [[[ONE[0] - 0.0006, ONE[1] + 0.0031, 0.0006], "Schwann cell", TALL, tagged("Schwann", 0.3)]] },
      { say: "In the brain and cord, one **oligodendrocyte** can wrap several at once.", who: "oligo", hold: 0.8, move: 2.4, see: (dt, st) => helpers(dt, st), tags: [[[OLI[0] + 0.0012, OLI[1] - 0.0012, OLI[2]], "Oligodendrocyte", 0, tagged("oligodendrocyte", 0.3)]] },
      { ask: { q: "Multiple sclerosis damages the myelin in the brain and spinal cord. Which cell made it?", a: ["Schwann cell", "Astrocyte", "Oligodendrocyte"], right: 2, why: "Schwann cells only work outside the brain and cord. They also guide an axon as it regrows, which is one reason a crushed nerve in a limb can recover." }, see: helpers, tags: [[[OLI[0] + 0.0012, OLI[1] - 0.0012, OLI[2]], "Oligodendrocyte", 0, (st) => st.since > 1.4 && told(st, "Schwann") < 0.9], [[RX - HALF + NODE * 4.5, TOP + 0.0028, 0.0006], "Schwann cells", TALL, (st) => told(st, "Schwann") > 2 && told(st, "guide") < 1], [[CRUSH + 0.0004, TOP - 0.0018, 0.0006], "Crushed here", 0, (st) => told(st, "They") > 0.3 && told(st, "guide") < 1.6]], tagsAfter: true },
    ] },
  ],
};
