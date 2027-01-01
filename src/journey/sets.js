// Pictures used more than once: each shows some parts and returns a view of them. Chapters build on these.
import { ease, MIX } from "./maths.js";
import { C, now, put, shot, tall, thread, w } from "./stage.js";
import { crowd, DYE, lights, NECK, warm } from "./rides.js";
import { CUT, JOIN } from "./bench.js";
import { along, inCord, motor, pain, touch } from "./roads";
export const left = (p) => [-p[0], p[1], p[2]];
export const wave = (k = 3) => 0.8 + 0.2 * Math.sin(now.clock * k);

/* ---------- views used more than once ---------- */
export const BRAIN = [0, 1.632, -0.012];
/** The whole body in glass, with the brain and cord in it. */
export const figure = (o = {}) => { put("bones", { g: o.bones ?? 0.38 }); put("cortex", { s: 1, busy: 0.9 }); put("cerebellum stem", { s: 1 }); put("cord", { s: 1, dye: "#ffd27a", glow: 0.3 }); put("pns", { s: 1, glow: 0.7, dye: "#ffcf6a" }); };
export const wholeBody = (az = 180, o = {}) => shot([0, 0.89, -0.02], 2.35, az + 8 * Math.sin(now.clock * 0.12), 3, { fog: 0.05, fit: 1.8, ...o });
/** The outside of the brain. */
export const outside = (o = {}) => { put("cortex", { s: 1, busy: o.busy ?? 0.7 }); put("cerebellum stem", { s: 1, busy: 0.4 }); };
/** One half of the brain taken away, to see the middle. Your left half is left. */
export const halved = (o = {}) => { put("cortex", { s: 1, half: 1 }); put("callosum", { s: 1, half: 1 }); put("cerebellum", { s: 1, half: 1 }); put("stem", { s: 1, half: o.stem ?? 0 }); put("thalamus hypothalamus pituitary", { s: 1 }); };
export const bed = () => { put("white greyCut nerveOut rootBack rootFront drg", { s: 1 }); };
export const MID = inCord(CUT, 0, 0);
export const SIDES = [[inCord(CUT, 0.05, 1.12), "Back"], [inCord(CUT, 0.05, -1.12), "Front"]];
export const slab = (o = {}) => shot([MID[0], CUT - 0.003, MID[2] - 0.001], o.d ?? 0.036, o.az ?? 180, o.el ?? 52, { fog: 3, close: 0.004, tall: 1.5, ...o });

export const LOOP = [[() => w.bench.loop.in[22], "In, from the muscle", 1], [() => w.bench.loop.gap, "One gap"], [() => w.bench.loop.out[34], "Out, to the quadriceps", 1]];

/* ---------- the big cell ---------- */
export const CELL = motor.pts[0];
export const cellView = (o = {}) => shot([CELL[0] - 0.0004, CELL[1] - 0.0002, CELL[2]], o.d ?? 0.0145, o.az ?? 150, o.el ?? 12, { fog: 22, close: 0.004, fov: 50, tall: 1.35, ...o });
export const bigCell = (ch = 0, spent = 0) => { warm(w.first, ch, spent); w.mineWant = 1; crowd(0.75, now.shot?.d * 0.95 || 0); thread("left", 0.7); w.mine.material.uniforms.uAt.value = -9; };
/** A signal setting off down the cell's own fibre. */
export const setOff = (age) => { if (age === undefined || age < 0 || age > 4) return; const s = age * 0.014; w.mine.material.uniforms.uAt.value = s; const q = along(motor, s); const on = ease(age / 0.2); lights.spark(q, 0.0011 * on, DYE.down, (x) => along(motor, Math.max(0, s - x))); lights.lamp(q, DYE.down, 0.004, 0.9); w.dots.add(...CELL, 0.003 + age * 0.008, DYE.down, on * Math.exp(-age * 2.2) * 0.9); };

/* ---------- the tools on some pages ---------- */
export const LEVELS = [
  ["C3 to C5", 1.478, "The **phrenic nerve** starts here, and it works the diaphragm. So C3, 4 and 5 keep you breathing.", "diaphragm"],
  ["C5", 1.462, "**Shoulder abduction** is the movement to test. The biceps reflex tests C5 and C6.", "deltoid"],
  ["C6", 1.446, "The skin of the **thumb** belongs to C6. The biceps reflex tests C5 and C6.", "biceps"],
  ["C7", 1.428, "The **triceps reflex** tests mainly C7: tap just above the elbow, and it straightens.", "triceps"],
  ["T1 to L2", 1.27, "The **sympathetic** nerve cells sit in the lateral horn, which is only found in this stretch.", "chain"],
  ["L3", 1.02, "**Knee extension** is the movement to test. The knee jerk tests mainly L3 and L4.", "quads"],
  ["L4", 0.99, "The skin of the inner calf and ankle belongs to L4. The knee jerk tests it too.", "quads"],
  ["L5", 0.962, "**Big toe extension** is the movement to test. Damage to this root is a common cause of foot drop.", "toe tibialis"],
  ["S1", 0.94, "The **ankle jerk** tests mainly S1, and so does feeling along the outer edge of the foot.", "calf"],
];
export const NERVES = [["cn1", "I", "olfactory-nerve"], ["cn2", "II", "optic-nerve"], ["cn3", "III", "oculomotor-nerve"], ["cn4", "IV", "trochlear-nerve"], ["cn5", "V", "trigeminal-nerve"], ["cn6", "VI", "abducens-nerve"], ["cn7", "VII", "facial-nerve"], ["cn8", "VIII", "vestibulocochlear-nerve"], ["cn9", "IX", "glossopharyngeal-nerve"], ["cn10", "X", "vagus-nerve"], ["cn11", "XI", "accessory-nerve"], ["cn12", "XII", "hypoglossal-nerve"]];
export const STRIP = [[0, "Leg", "Near the middle of your head, dipping down between the two halves."], [0.26, "Trunk and arm", "Over the top, between the leg and the hand."], [0.52, "Hand", "Out to the side. It takes up a huge stretch, because fingers need such fine control."], [0.8, "Face", "Lower still. Like the hand, it gets far more room than its size would suggest."]];
export const SPOTS = { broca: [0.0555, 1.63, 0.034, 0.0125], wernicke: [0.0605, 1.634, -0.045, 0.0135], prefrontal: [0.05, 1.645, 0.053, 0.021], premotor: [0.047, 1.664, 0.022, 0.0135], hearing: [0.0615, 1.632, -0.013, 0.01], sight: [0.006, 1.622, -0.09, 0.016] };

/* ---------- damage ---------- */
export const CHESTCUT = 1.3;
export const at = (p, y, from = 0) => { for (let i = 0; i < p.pts.length; i++) if (p.at[i] >= from && Math.abs(p.pts[i][1] - y) < 0.0012) return p.at[i]; return 0; };
export const CORDDOWN = at(motor, CHESTCUT), TOUCHCUT = at(touch, CHESTCUT, 1.3), NONE = 99;
/** Where each wire stops, and what you'd find in each leg. Each finding: [movement, tone and reflexes, touch and position, pain and temperature]. */
export const CUTS = {
  none: { name: "Nothing cut", short: "Nothing", cut: {}, find: { R: ["Normal", "Normal", "Normal", "Normal"], L: ["Normal", "Normal", "Normal", "Normal"] }, why: "Every wire reaches the other end. Pick somewhere to cut." },
  brain: { name: "Left side of the brain", short: "Left brain", spot: [0.017, 1.648, -0.02], cut: { downR: 0.045, touchR: 1.82, painR: 1.81 }, find: { R: ["Weak", "Stiff, with brisk reflexes", "Reduced", "Reduced"], L: ["Normal", "Normal", "Normal", "Normal"] }, why: "The ways up have already crossed when they get here, and the way down crosses further on. So everything that’s wrong is on the **right**. The arm and face can be weak too. In the first days the leg may be floppy, and the stiffness comes later." },
  half: { name: "Right half of the cord, at the chest", short: "Right half of the cord", spot: [-0.006, 1.3, -0.07], cut: { downR: CORDDOWN, touchR: TOUCHCUT, painL: 0 }, find: { R: ["Weak", "Floppy at first, then stiff", "Lost", "Normal"], L: ["Normal", "Normal", "Normal", "Lost"] }, why: "This is **Brown-Séquard syndrome**. Movement and position sense go on the same side. Pain and temperature go on the other, because that pathway had already crossed. A clean half is rare, so real patients are often mixed." },
  whole: { name: "The whole cord, at the chest", short: "The whole cord", spot: [0, 1.3, -0.07], cut: { downR: CORDDOWN, downL: CORDDOWN, touchR: TOUCHCUT, touchL: TOUCHCUT, painR: 0, painL: 0 }, find: { R: ["Lost", "Floppy at first, then stiff", "Lost", "Lost"], L: ["Lost", "Floppy at first, then stiff", "Lost", "Lost"] }, why: "Nothing gets past in either direction. At first the legs are floppy with no reflexes, which is called **spinal shock**. Over days to weeks the reflexes come back, and stiffness can follow." },
  fibula: { name: "Nerve at the neck of the right fibula", short: "Nerve in the right leg", spot: [-0.112, 0.4, -0.045], cut: { downR: NECK }, find: { R: ["Can’t lift the foot", "Shin muscles floppy, wasting later. Knee and ankle jerks normal", "Reduced on top of the foot", "Reduced on top of the foot"], L: ["Normal", "Normal", "Normal", "Normal"] }, why: "This is the **common fibular nerve**. Only what it supplies is affected: the muscles that dorsiflex and evert the foot. The knee jerk is normal, because its nerve leaves higher up." },
};
// The pain wires are cut where they pass the chest, on the side they've crossed to.
export const PAINCUT = at(pain, CHESTCUT, 1.2); for (const c of Object.values(CUTS)) for (const k of ["painR", "painL"]) if (c.cut[k] === 0) c.cut[k] = PAINCUT;
export const wires = (cut = {}, o = {}) => { for (const [n, k] of [["wireDownR", "downR"], ["wireDownL", "downL"], ["wireTouchR", "touchR"], ["wireTouchL", "touchL"], ["wirePainR", "painR"], ["wirePainL", "painL"]]) thread(n, o[k] ?? 1, { gone: cut[k] ?? NONE }); };
export const ghost = () => { put("bones", { g: 0.3 }); put("cortex", { g: 0.3, busy: 0.5 }); put("cerebellum stem", { g: 0.4 }); };

export function at3(p, x, y, z) { return [p[0] + x, p[1] + y, p[2] + z]; }

/** The knee jerk's loop, on a slice of cord, from the start of each line. b.hush: what quietens the other muscle is what matters. */
export function reflex(st) {
  const a = st?.age ?? now.clock, far = st?.sc.age ?? 9, hush = !!st?.b.hush; bed(); put("loopIn loopOut loopMid loopRest", { s: 1 }); now.hip = -1.42; now.knee = 1.36; now.foot = 0.3;
  const { loop } = w.bench, O = w.over, t = Math.max(0, a - 0.9) % 4.6, between = (p, q) => clampK((t - p) / (q - p));
  // A light that runs along a line, with its tail behind it.
  const run = (path, k, dye, size = 0.00085) => { if (k <= 0 || k >= 1) return; for (let j = 0; j < 12; j++) { const u = k - j * 0.014; if (u < 0) break; const x = u * (path.length - 1), i = Math.floor(x), p = path[i], q = path[Math.min(path.length - 1, i + 1)], f = x - i; O.add(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, size * (1 - j / 16), dye, (j ? 0.4 : 0.95) * (1 - j / 13)); } };
  const pop = (at, q, dye, size = 1) => { if (q <= 0 || q >= 1) return; O.add(...at, (0.0007 + 0.0016 * q) * size, dye, 1.1 * (1 - q)); for (let i = 0; i < 14; i++) { const z = i * 2.4, r = 0.00034 * size * Math.sqrt((i + 1) / 14) * (0.4 + q); w.dots.add(at[0] + Math.cos(z) * r, at[1] + 0.0003, at[2] + Math.sin(z) * r - 0.0004 * size * (0.5 - q), 0.00016, dye, 0.9 * (1 - q)); } };
  run(loop.in, between(0, 1.5), DYE.touch); pop(loop.gap, between(1.5, 2.2), DYE.gold, 1.15); run(loop.out, between(1.95, 3.5), DYE.out);
  run(loop.side, between(1.22, 1.6), DYE.touch, 0.00065); pop(loop.mid, between(1.58, 2.1), DYE.white, 0.7); run(loop.on, between(1.9, 2.3), DYE.white, 0.00065);
  const fired = between(1.9, 2.1) * (1 - between(2.8, 3.8)), quiet = hush ? between(2.2, 2.6) * (1 - between(4, 4.5)) : 0;
  put("loopOut", { glow: fired * 0.8, dye: "#ff9a4c" }); put("loopMid", { glow: hush ? 0.5 + 0.35 * wave() : 0.12, dye: "#b98cff" }); put("loopRest", { glow: 0.3 + 0.5 * quiet, dye: quiet > 0.2 ? "#2c2a3c" : "#8a7670" });
  if (quiet) pop(loop.hush, between(2.25, 2.9), DYE.white, 0.6);
  const k = ease((far - 1.2) / 5), l = (p, q) => p + (q - p) * k;
  return shot([l(-0.0034, -0.0043), CUT, MID[2] - l(0.0002, 0.0001)], l(0.0325, tall() ? 0.0262 : 0.0315), 180 + 2.5 * Math.sin(now.clock * 0.3), 62, { fog: 3, close: 0.004, tall: 1.5 });
}
/** The junction between two cells, k from 0 to 5. */
export function junction(k, o = {}) {
  const [x, y, z] = JOIN, B = w.bench; put("sender", { g: 1, glow: 0.55 * Math.exp(-(((k - 0.75) / 0.5) ** 2)), dye: C.down }); put("catcher locks", { s: 1 });
  const land = ease((k - 3) / 0.35) * (1 - ease((k - 4.1) / 0.5)); put("locks", { glow: land, dye: "#ffd27a" }); put("catcher", { glow: land * 0.4, dye: "#ff9a4c" });
  if (k < 1.3) { const p = [x, y + 0.016 - 0.011 * ease(k / 0.9), z]; lights.spark(p, 0.002 * ease(k / 0.06) * (1 - ease((k - 1) / 0.3)), DYE.down, (d) => [x, Math.min(y + 0.017, p[1] + d), z]); }
  const D = w.dots, c = now.clock;
  if (!o.ions && k > 1 && k < 2.4) for (let i = 0; i < 34; i++) { const a = i * 2.4, h = (i * 0.618) % 1, q = clampK((k - 1 - h * 0.3) / 0.7), far = 0.0095 - 0.0055 * ease(q); D.add(x + Math.cos(a) * far, y + 0.0022 + h * 0.0035, z + Math.sin(a) * far, 0.0007, DYE.touch, 0.9 * Math.min(1, q * 5) * (1 - ease((k - 2) / 0.4))); }
  B.sacs.forEach((s, i) => { const go = i % 3 === 0, d = go ? ease((k - 1.75 - (i % 5) * 0.06) / 0.4) : 0, back = ease((k - 4.2) / 0.7), open = go ? ease((k - 2.15 - (i % 5) * 0.06) / 0.25) * (1 - back) : 0, wob = Math.sin(c * 1.4 + i) * 0.00012; const Y = s[1] + (y + 0.0015 - s[1]) * d * (1 - back); D.add(s[0] + wob, Y + wob, s[2] + wob, 0.0011 * (1 - 0.6 * open), DYE.gold, 0.85 * (1 - open)); });
  if (k > 2.1) for (let i = 0; i < 120; i++) { const s = B.sites[i % B.sites.length], h = (i * 0.618) % 1, a = i * 2.4, q = clampK((k - 2.15 - h * 0.35) / 0.75), away = ease((k - 4.05 - h * 0.3) / 0.6); if (q <= 0 || away >= 1) continue; const e = ease(q); D.add(s[0] + Math.cos(a) * 0.0004 * (1 - e) + Math.cos(a) * 0.005 * away, y + 0.0009 - 0.0013 * e + 0.0008 * away, s[2] + Math.sin(a) * 0.0004 * (1 - e) + Math.sin(a) * 0.005 * away, 0.00042, DYE.gold, 0.9 * (1 - away)); }
  return shot([x, y + 0.0012, z], 0.028, 8 + 10 * Math.sin(c * 0.2), 7, { fog: 3, close: 0.004, tall: 1.4 });
}
export const clampK = (v) => Math.min(1, Math.max(0, v));

/* ---------- staging a line ---------- */
const plain = (b) => (b.plain ??= (b.say ?? "").replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1").replaceAll("’", "'"));
// How long each letter and pause takes, near enough, to find when a word is said.
const weigh = (t) => { let n = 0; for (const c of t) n += c === "." || c === "?" ? 9 : c === "," || c === ":" ? 5 : 1; return n; };
/** Seconds since the eye reached a word of this line. Below 0 if that's still to come. */
export const said = (st, word) => { if (!st.begun || !st.T) return -9; const t = plain(st.b), i = t.indexOf(word), all = st.T - 0.45 - (st.b.hold ?? 0); if (i < 0) throw new Error("No such word: " + word); return st.age - (weigh(t.slice(0, i)) / Math.max(1, weigh(t) - 9)) * all; };
/** 0 to 1, smoothly, from when a word is said, over so many seconds. early: how long before the word it starts. */
export const from = (st, word, secs = 0.8, early = 0.15) => ease((said(st, word) + early) / secs);
/** A view part of the way from one to another, for a move made by hand. */
export const between = (a, b, e) => {
  const g = (k) => Math.exp(Math.log(a[k]) + (Math.log(b[k]) - Math.log(a[k])) * e), r = Math.log(b.d / a.d), way = Math.abs(r) > 0.25 ? (Math.exp(r * e) - 1) / (Math.exp(r) - 1) : e;
  return { at: a.at.clone().lerp(b.at, way), d: g("d"), q: a.q.clone().slerp(b.q, e), fov: a.fov + (b.fov - a.fov) * e, fog: g("fog"), close: g("close"), near: g("near") };
};
/** Seconds since the eye reached a word of the explanation, once a question has been answered. Below 0 if that's still to come. */
export const told = (st, word) => {
  if (!st.answered || !st.T) return -9; st.toldFrom ??= st.then?.at ?? 0.9; const t = (st.b.plainWhy ??= st.b.ask.why.replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1").replaceAll("’", "'")), i = t.indexOf(word); if (i < 0) throw new Error("No such word: " + word);
  return st.age - st.toldFrom - (weigh(t.slice(0, i)) / Math.max(1, weigh(t) - 9)) * Math.max(1.5, st.T - 2.8);
};
/** A value that goes evenly from one word to the next. f is said or told, and each row is [a word, or seconds since the line began, the value]. */
export const keyed = (f, st, rows) => { const at = rows.map(([x]) => (typeof x === "number" ? x : st.age - f(st, x))); if (f(st, rows.find((x) => typeof x[0] === "string")[0]) === -9) return rows[0][1]; let i = 0; while (i < rows.length - 2 && st.age > at[i + 1]) i++; return rows[i][1] + (rows[i + 1][1] - rows[i][1]) * clampK((st.age - at[i]) / Math.max(0.05, at[i + 1] - at[i])); };
/** Comes to this picture through the dark, where flying there would only pass through a tangle. Say it in `see`. */
export const unseen = () => { if (!now.fresh || !now.from) return; now.cut = 1; for (const p of Object.values(w.parts)) for (const k in p.now) p.now[k] = 0; for (const m of Object.values(w.line)) m.material.uniforms.uShow.value = 0; };
/** Makes a part fatter or thinner, or cuts it off beyond a place along x, for as long as it's asked to each frame. It keeps its shape while it fades away. */
export const mould = (names, o) => { for (const n of names.split(" ")) { const p = w.parts[n]; if (!p.mould) for (const m of [p.solid, p.glass]) m.onBeforeRender = () => { const u = m.material.uniforms, on = p.mould.clock === now.clock || !(p.want.s || p.want.g); u.uSwell.value = on ? p.mould.swell ?? 0 : 0; if (on && p.mould.till !== undefined) u.uClip.value.set(1, 0, 0, p.mould.till); else if (on && p.mould.from !== undefined) u.uClip.value.set(-1, 0, 0, -p.mould.from); }; p.mould = { ...o, clock: now.clock }; } };
