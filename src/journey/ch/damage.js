// Chapter 8: what happens when something's cut. It's all seen from behind, so that left is on the left.
import { C, now, put, shot, size, tall, w } from "../stage.js";
import { DYE } from "../rides.js";
import { SECOND, HAND } from "../world.js";
import { along, inCord, kick, stretch } from "../roads";
import { cutting, HOT, SHOWN, SNIP } from "../toys.js";
import { atHeight, aura, between, bigToe, burst, cable, haze, heard, hexOf, lerp, mix3, onWire, posed, ramp, reached, road6, sixWires, spread, wireOn } from "../extras.js";
import * as sound from "../sound.js";

const drift = (at, by, secs) => at + by * Math.sin((now.clock * 6.283) / secs);
/** A name that's there for part of a line only. */
let K = 0; const on = (p, name, flip, a = 0, b = 99) => [() => (K >= a && K < b ? (typeof p === "function" ? p() : p) : [0, -40, 0]), name, flip];
const ghost = (k = 1) => { put("bones", { g: 0.34 * k }); put("cortex", { g: 0.34 }); put("cerebellum stem", { g: 0.34 }); };
const body = (o = {}) => shot([o.x ?? 0, (o.y ?? 0.885) - (o.low && !tall() ? 0.07 : 0), -0.02], 2.35, drift(o.az ?? 184, 5, 34), 3, { fog: 0.05, fit: (o.fit ?? 1.94) * (o.low && !tall() ? 1.1 : 1) });
/** The last chapter's leg was bent. It comes down straight as this one begins. */
const settled = (dt, st) => { const up = (st.sc.up = (st.sc.up ?? 0) + dt), k = 1 - ramp(up, 0.5, 2.6); now.hip = -1.42 * k; now.knee = 1.36 * k; return up > 2.4; };

/* ---------- first cell or second ---------- */
const CORD = 1.36, TAIL = SECOND + 0.19, RED = C.down, ORANGE = "#ff9a3c";
/** The way down to the right leg, as its two cells. cut: 1 or 2, and age, seconds since. */
const pair = (cut, age = 0) => {
  const q = road6().down, i = q.at.findIndex((s) => s > HAND), part = (a, b) => ({ pts: q.pts.slice(a, b), at: q.at.slice(a, b) }), o = { speed: 0.5, gap: 0.5, long: 0.09, fat: 0.0016 };
  cable("cell1", part(0, i), 0.0062, RED, { ...o, seed: 0.2 }); cable("cell2", part(i, q.pts.length), 0.0062, ORANGE, { ...o, seed: 0.2 });
  const at = cut === 1 ? atHeight("down", CORD) : cut === 2 ? TAIL : 99, k = { gone: age > 0 ? at : 99, wide: 0.004 + 0.01 * ramp(age, 0, 0.35), hot: 0.4 + 1.2 * Math.exp(-age * 0.5), head: age * 0.6 };
  wireOn("cell1", 1, cut === 1 ? k : {}); wireOn("cell2", 1, cut === 2 ? k : cut === 1 && age > 0 ? { fire: 0 } : {});
  const [a, b] = [q.pts[0], onWire("down", q.at[i])], beat = 0.9 + 0.1 * Math.sin(now.clock * 3); w.over.add(...a, 0.04 * beat, DYE.down, 1); w.over.add(...b, 0.036 * beat, hexOf(ORANGE), 1);
  if (cut && age > 0) burst(onWire("down", at), age, 0.9); return q.pts[i];
};
const SECONDCELL = () => onWire("down", SECOND + 0.004), FIRSTCELL = () => onWire("down", 0.002);
const muscle = (k, glow, pull = 0) => put("tibialis", { s: k, glow, dye: "#ff8a4c", pull });
const cells = (dt, st) => { K = st.k; if (settled(dt, st)) { ghost(); muscle(1, 0.35 + 0.25 * Math.sin(now.clock * 3)); } else ghost(); pair(); return body({ az: 186 }); };
/** The reflex in the thigh, going round and round. */
const loop = (k, m = 1) => { if (k < 0.02) return; const u = (now.clock * 1.15) % 1, at = ([x, y, z]) => [x * m, y, z], run = (path, v, dye) => { if (v > 0 && v < 1) for (let j = 0; j < 9; j++) { const s = v - j * 0.02; if (s > 0) w.over.add(...at(along(path, s * path.length)), 0.017 * (1 - j / 12), dye, 0.75 * k * (1 - j / 10)); } }; run(stretch, u / 0.45, DYE.touch); run(kick, (u - 0.48) / 0.45, DYE.out); w.over.add(...inCord(1.138, 0, 0), 0.03, DYE.gold, 0.6 * k * Math.exp(-(((u - 0.47) / 0.07) ** 2))); };
const upper = (dt, st) => {
  K = st.k; ghost(); const a = st.age - 1.1, k = ramp(st.k, 0.42, 0.56); if (a > 0 && !st.cut) { st.cut = 1; sound.play("cut"); } pair(1, a); loop(k);
  // Stiff: pulling all the time, with nothing to hold it back.
  put("quads", { s: 0, g: 1 * ramp(a, 0.6, 1.6), glow: ramp(st.k, 0.25, 0.4) * (0.72 + 0.2 * Math.sin(now.clock * 7.2)), dye: "#ff7d1c" }); muscle(ramp(a, 0.2, 1), 0.3 + 0.5 * ramp(st.k, 0.25, 0.4));
  return between(shot(onWire("down", atHeight("down", CORD)), 0.52, drift(190, 3, 20), 6, { fog: 0.12 }), shot([-0.02, 0.985, -0.02], 2, lerp(194, 155, ramp(st.k, 0.55, 1.05)), 4, { fog: 0.06, fit: 1.6 }), ramp(a, 1.3, 3.6));
};
const SOLE = spread([[-0.078, 0.004, -0.085], [-0.098, 0.004, -0.06], [-0.117, 0.006, -0.02], [-0.13, 0.008, 0.025], [-0.124, 0.009, 0.062], [-0.1, 0.01, 0.083], [-0.074, 0.01, 0.086]].map(([x, y, z]) => [x, y + 0.006, z]), 60);
/** The sole is stroked twice, from the heel up the outer edge and across. What should happen, and then what does. */
const sole = (dt, st) => {
  K = st.k; const A = reached(st, "should go") - 0.55, B = reached(st, "goes up") - 0.75, down = ramp(A, 0, 0.35) * (1 - ramp(B, -0.5, -0.1)), up = ramp(B, 0, 0.5);
  put("shin foot", { s: 1 }); put("femur patella", { g: 0.5 }); put("toe", { s: 1, glow: 0.15 + 0.75 * up, dye: "#ff8a4c" }); put("calf", { g: 0.35 }); bigToe(0.95 * up - 0.6 * down); now.foot = -0.1 * up + 0.05 * down;
  for (const [t, secs] of [[A, 1.05], [B, 0.75]]) { const go = (t + secs) / (secs + 0.05); if (go > 0 && go < 1.35) for (let j = 0; j < 46; j++) { const q = Math.min(1, go) - j * 0.018; if (q > 0) w.over.add(...mix3(SOLE[Math.floor(q * 58.99)], SOLE[Math.floor(q * 58.99) + 1], (q * 58.99) % 1), j ? 0.0085 : 0.014, DYE.white, (j ? 0.5 * (1 - j / 46) : 1) * (1 - ramp(go, 1.05, 1.35))); } }
  return shot([-0.084, 0.062, 0.012], 0.49, drift(98, 4, 18), -24, { fog: 0.2, tall: 1.5 });
};
const lower = (dt, st) => {
  K = st.k; ghost(); const a = st.age - 1.1, gone = ramp(a, 0.9, 2.2); if (a > 0 && !st.cut) { st.cut = 1; sound.play("cut"); } pair(2, a);
  // Floppy and wasting. Now and then a few fibres twitch by themselves.
  const c = now.clock * 1.9, tick = Math.max(0, Math.sin(c * 3.1) * Math.sin(c * 7.3) - 0.45) * 2 * ramp(st.k, 0.55, 0.65);
  put("shin foot", { s: 1, g: 0 }); put("tibialis", { s: 1, glow: lerp(0.5, 0.82, gone), dye: gone > 0.4 ? "#8b7484" : "#ff8a4c", pull: lerp(0.3, -0.15, gone) + tick * 1.2 }); if (tick > 0.05) { const p = [-0.09 - 0.01 * Math.sin(c * 2), 0.27 + 0.05 * Math.sin(c), 0.01]; w.over.add(...p, 0.02, DYE.out, tick * 0.9); }
  now.foot = lerp(0.02, 0.42, gone); return between(between(shot(onWire("down", TAIL), 0.5, drift(196, 3, 20), 4, { fog: 0.12 }), shot([-0.06, 0.56, 0], 1.5, drift(246, 4, 30), 5, { fog: 0.06, fit: 1.2 }), ramp(a, 1.1, 3.4)), shot([-0.09, 0.235, 0.03], 0.7, drift(286, 4, 30), 4, { fog: 0.1, fit: 0.7 }), ramp(st.k, 0.48, 0.78));
};

/* ---------- cut it, and see ---------- */
/** Every wire at a height in the cord, or only some of them. */
const level = (y, only = ["downR", "downL", "touchR", "touchL", "painR", "painL"]) => () => Object.fromEntries(only.map((n) => [n, atHeight(n.slice(0, -1), y, n[0] !== "d")]));
const PLACE = {
  brain: { cut: level(1.648, ["downR", "touchR", "painR"]), at: [0.018, 1.612, -0.02], d: 0.42 },
  half: { cut: level(1.3, ["downR", "touchR", "painL"]), at: [-0.01, 1.3, -0.07], d: 0.4 },
  low: { cut: level(HOT.whole[1]), at: [0, HOT.whole[1], -0.06], d: 0.4 }, chest: { cut: level(1.3), at: [0, 1.3, -0.07], d: 0.4 }, high: { cut: level(1.355), at: [0, 1.355, -0.07], d: 0.4 },
  fibula: { cut: () => ({ downR: atHeight("down", 0.398), btouchR: atHeight("btouch", 0.398), bpainR: atHeight("bpain", 0.398) }), at: [-0.1, 0.405, -0.045], d: 0.4 },
};
const RIGHT = { downL: 0, touchL: 0, painL: 0, btouchL: 0, bpainL: 0 };
const TOY = { brain: "brain", half: "half", whole: "low", fibula: "fibula" };
/** Goes in to a place, cuts it, and stays close. a: seconds since it set off. out: 0 to 1 as it comes back to `then`, to see what that does. */
const operate = (name, a, view, out, then = view, left = 1) => {
  const P = PLACE[name], cut = (P.list ??= P.cut()), age = a - SNIP; ghost(1 - 0.35 * ramp(a, 0.2, 0.9) * (1 - out)); sixWires({ cut, age, lost: out, base: 1 + 0.25 * out, show: then !== view && name === "fibula" ? RIGHT : left < 1 ? Object.fromEntries([..."downR downL touchR touchL painR painL btouchR btouchL bpainR bpainL".split(" ")].map((n) => [n, left])) : {} }); if (age > 0) for (const [n, q] of Object.entries(cut)) burst(onWire(n.slice(0, -1), q, n.endsWith("R")), age, 0.55);
  const near = shot(P.at, P.d * (1 + 0.1 * ramp(a, 1, 9)), drift(184, 5, 22), 5, { fog: 0.12 }); return out > 0 ? between(near, then, out) : between(view, near, ramp(a, 0, SNIP));
};
/** The places that can be cut, with a slow beat to show that they can be tapped. */
const spots = (k) => { for (const [n, p] of Object.entries(HOT)) { const b = (now.clock * 0.55 + p[1] * 0.4) % 1; w.over.add(...p, 0.03, DYE.white, 0.8 * k); w.over.add(...p, 0.03 + 0.055 * b, DYE.white, 0.45 * k * (1 - b)); } };
const see = (dt, st) => {
  const view = body({ fit: tall() ? 1.95 : 1.78, az: 182, low: 1 }); if (!st.pick) { ghost(); sixWires(); spots(1); return view; } const a = st.age - st.cutAt;
  if (st.was && a < 0.45) { ghost(); const P = PLACE[TOY[st.was]], N = PLACE[TOY[st.pick]]; sixWires({ cut: P.list, age: 9, back: ramp(a, 0, 0.4) }); return between(view, shot(N.at, N.d, drift(184, 5, 22), 5, { fog: 0.12 }), ramp(a, 0, SNIP)); }
  spots(0.8 * ramp(a, SHOWN + 0.6, SHOWN + 1.6)); return operate(TOY[st.pick], a, view, ramp(a, SHOWN - 0.9, SHOWN + 0.9));
};

/* ---------- four people ---------- */
// What they've noticed is shaded on the body, as on a chart: orange where it's weak, blue where touch has gone, green where pain has. It says nothing about why.
const WEAK = hexOf("#ff8a3c"), NUMB = DYE.touch, PIN = DYE.pain;
const LEG = spread([[-0.09, 0.84, -0.01], [-0.082, 0.64, -0.01], [-0.076, 0.45, -0.03], [-0.085, 0.27, -0.04], [-0.08, 0.1, -0.03]], 13), ARM = spread([[-0.19, 1.37, -0.03], [-0.215, 1.23, -0.045], [-0.243, 1.09, -0.03], [-0.262, 0.95, 0.0], [-0.285, 0.8, 0.035]], 12), FOOT = spread([[-0.082, 0.06, -0.05], [-0.088, 0.04, 0.02], [-0.09, 0.025, 0.08]], 5), TOP = spread([[-0.088, 0.072, 0.0], [-0.092, 0.055, 0.035], [-0.096, 0.035, 0.07], [-0.098, 0.022, 0.1]], 6), TRUNK = [1.25, 1.18, 1.11, 1.04, 0.97, 0.9].flatMap((y) => [-0.075, 0, 0.075].map((x) => [x, y, 0.01])), mirror = (l) => l.map(([x, y, z]) => [-x, y, z]);
/** Where a point on the right foot goes when the ankle bends. */
const footed = ([x, y, z], a) => { const c = Math.cos(a), q = Math.sin(a), dy = y - 0.0793, dz = z + 0.0434; return [x, 0.0793 + c * dy - q * dz, -0.0434 + q * dy + c * dz]; };
const shade = (pts, dye, k, r = 0.085) => aura(pts, r, dye, 0.5 * k);
const person = (k) => { ghost(k); put("cord", { s: 1 }); put("pns", { g: 0.3 }); };
/** A step with the right leg, again and again. u: 0 to 1 through it. The foot hangs, and comes down with a slap. */
const step = (u) => { const key = (...l) => { let i = 0; while (i < l.length - 2 && u > l[i + 1][0]) i++; return lerp(l[i][1], l[i + 1][1], ramp(u, l[i][0], l[i + 1][0])); }; now.hip = key([0, -0.36], [0.5, 0.16], [0.6, 0.12], [0.9, -0.42], [1, -0.36]); now.knee = key([0, 0.04], [0.45, 0.06], [0.68, 0.8], [0.94, 0.06], [1, 0.04]); now.foot = key([0, 0.1], [0.07, 0.36], [0.5, -0.12], [0.62, 0.42], [0.95, 0.4], [1, 0.1]); };
const legOnly = (foot) => { put("bones", { g: 0.22 }); put("pelvis", { g: 0.5 }); put("femur patella shin foot", { s: 1, g: 0 }); if (foot) haze([-0.09, 0.05, 0.03], 0.1, WEAK, 0); return shot([-0.05, 0.43, 0.02], 1.2, drift(252, 5, 26), 5, { fog: 0.07, fit: 1.04, wide: 0.84 }); };
const sam1 = (dt, st) => { K = st.k; const u = (now.clock / 1.7) % 1; if (st.slap !== undefined && u < st.slap && st.k > 0.45) sound.play("knock"); st.slap = u; step(u); return legOnly(); };
const sam2 = (dt, st) => { K = st.k; const up = ramp(st.k, 0.08, 0.2) * (1 - ramp(st.k, 0.42, 0.5)); now.foot = 0.55 * up; shade(TOP.map((p) => footed(p, now.foot)), NUMB, 1.5 * ramp(st.k, 0.72, 0.82), 0.05); put("calf", { s: 0, g: ramp(st.k, 0, 0.1), glow: up * 0.9, dye: "#ff8a4c" }); return legOnly(); };
const chart = (o, paint) => (dt, st) => { K = st.k; person(1); paint(st.k, st); return body({ fit: 1.9, ...o }); };
const priya1 = chart({ az: 196, x: -0.03 }, (k) => { shade(ARM, WEAK, ramp(k, 0.28, 0.36)); shade(LEG, WEAK, ramp(k, 0.42, 0.5), 0.1); shade([[-0.03, 1.555, 0.045], [-0.022, 1.548, 0.06]], WEAK, 1.3 * ramp(k, 0.68, 0.76), 0.055); });
const priya2 = chart({ az: 196, x: -0.03 }, (k) => { const beat = 0.5 + 0.5 * Math.sin(now.clock * 6); shade(ARM, WEAK, 0.7 + 0.5 * ramp(k, 0.34, 0.42)); shade(LEG, WEAK, 0.7, 0.1); haze([-0.078, 0.455, 0.01], 0.1 + 0.03 * beat, hexOf("#ffd08a"), 1.1 * ramp(k, 0.66, 0.74) * (0.6 + 0.4 * beat)); });
const tom1 = chart({ az: 186 }, (k) => { shade(LEG, WEAK, ramp(k, 0.24, 0.34), 0.1); shade(FOOT, NUMB, 1.3 * ramp(k, 0.55, 0.65), 0.07); });
const tom2 = chart({ az: 186 }, (k) => { shade(LEG, WEAK, 0.45, 0.1); shade(FOOT, NUMB, 0.6, 0.07); shade(mirror(LEG), PIN, 1.15 * ramp(k, 0.1, 0.25), 0.1); });
const aisha1 = chart({ az: 184 }, (k) => { for (const l of [LEG, mirror(LEG)]) { shade(l, WEAK, ramp(k, 0.38, 0.48), 0.1); shade(l, NUMB, 0.75 * ramp(k, 0.66, 0.76), 0.125); } shade(TRUNK, NUMB, 0.55 * ramp(k, 0.62, 0.72), 0.11); });
const aisha2 = chart({ az: 184 }, (k) => { for (const l of [LEG, mirror(LEG)]) shade(l, WEAK, 1 - 0.35 * ramp(k, 0.1, 0.3) * (0.5 + 0.5 * Math.sin(now.clock * 2)), 0.1); for (const l of [LEG, mirror(LEG)]) shade(l, NUMB, 0.7, 0.125); shade(TRUNK, NUMB, 0.5, 0.11); });
/** What each cut has done, once the picture comes back to the limbs. k: how far it has come. */
const legsOnly = (o = {}) => shot([o.x ?? 0, o.y ?? 0.68, -0.02], 1.9, drift(o.az ?? 186, 5, 26), 3, { fog: 0.06, fit: o.fit ?? 1.5 });
const BOTH = [LEG, mirror(LEG)];
const AFTERWARDS = {
  fibula: { look: (k, st) => { const t = heard(st, "The calf"); put("calf", { g: 0.9 * ramp(t, -0.5, 0.3), glow: 0.75 * ramp(t, -0.3, 0.3) * (1 - 0.6 * ramp(t, 2, 3)), dye: "#ff8a4c" }); w.over.add(...onWire("down", atHeight("down", 0.398)), 0.05 + 0.02 * Math.sin(now.clock * 6), DYE.down, 0.7 * ramp(heard(st, "squashed"), -0.2, 0.3) * (1 - k)); put("shin foot", { s: k, g: 0 }); put("tibialis toe", { s: k, glow: 0.85 * k, dye: "#6b5a68" }); now.foot = 0.44 * k; shade(TOP.map((p) => footed(p, 0.44 * k)), NUMB, 0.9 * k, 0.05); }, view: () => shot([-0.085, 0.25, 0.01], 0.8, drift(252, 5, 26), 4, { fog: 0.08, fit: 0.68 }) },
  brain: { look: (k) => { shade(ARM, WEAK, 0.75 * k); shade(LEG, WEAK, 0.75 * k, 0.1); shade([[-0.03, 1.555, 0.045], [-0.022, 1.548, 0.06]], WEAK, 1.2 * k, 0.055); }, view: () => body({ fit: 1.98, az: 192, x: -0.03 }) },
  half: { look: (k) => { shade(LEG, WEAK, 0.7 * k, 0.1); shade(FOOT, NUMB, k, 0.07); shade(mirror(LEG), PIN, 0.85 * k, 0.1); }, view: () => legsOnly({ x: 0.075 }) },
  high: { look: (k, st) => { const fade = 1 - 0.6 * ramp(heard(st, "mean the nerves"), -0.2, 0.7); for (const l of BOTH) { shade(l, WEAK, 0.55 * k * fade, 0.1); shade(l, NUMB, 0.45 * k * fade, 0.125); } shade(TRUNK, NUMB, 0.4 * k, 0.11); const arms = ramp(heard(st, "the arms"), -0.2, 0.5), legs2 = ramp(heard(st, "mean the nerves"), -0.2, 0.7); put("cord", { s: legs2 }); put("legNerves", { s: legs2, glow: 0.8 * legs2, dye: "#ffcf6a" }); if (legs2) w.over.add(...inCord(1.355, 0, 0), 0.05 + 0.006 * Math.sin(now.clock * 5), DYE.down, 0.95 * legs2); put("armNerves", { g: 0.3, s: arms, glow: 0.8 * arms, dye: "#ffcf6a" }); }, show: (st) => 1 - ramp(heard(st, "mean the nerves"), -0.4, 0.5), view: () => body({ fit: 1.98 }) },
  // Limp at first. Then the loops in the cord start up again, and then there's nothing to hold them back.
  chest: { look: (k, st) => { const back = ramp(heard(st, "reflexes come"), -0.2, 0.8), stiff = ramp(heard(st, "stiffness"), -0.2, 0.7); loop(back * k); loop(back * k, -1); for (const l of BOTH) { shade(l.slice(0, 7), hexOf("#8a90b8"), 0.5 * k * (1 - back), 0.1); shade(l.slice(0, 7), WEAK, k * (0.35 * back * (0.5 + 0.5 * Math.sin(now.clock * 7.2)) + 0.75 * stiff), 0.1); } }, view: () => legsOnly({ y: 0.72, fit: 1.46 }) },
};
/** The same plain view for everyone until they've answered. Then it goes in close to where it's cut, stays there for most of the explanation, and comes back to the limbs once. */
const asked = (name, stay = 0.62) => (dt, st) => {
  const view = body({ fit: 1.98, low: 1 }), a = st.answered ? st.since - 0.5 : -1; if (a < 0) { person(1); return view; } if (a > SNIP && !st.cut) { st.cut = 1; sound.play("cut"); }
  heard(st, ""); const W = AFTERWARDS[name], from2 = (st.T ?? 9) * stay, out = st.why ? ramp(st.age, from2, from2 + 2.2) : 0, seen = operate(name, a, view, out, W.view(), W.show?.(st)); W.look(out, st); K = out; return seen;
};
/** What's wrong on each side, in words. */
const sides = (left, right, ...more) => [[[0.17, 0.6, -0.02], left, 1, () => K > 0.8], [[-0.17, 0.6, -0.02], right, 0, () => K > 0.8], ...more];
const patient = (id, name, cut, lines, a, right, why, tags) => ({ id, name, beats: [...lines.map(([say, look, tags]) => ({ say, see: look, tags: tags ?? [] })), { ask: { q: "Where’s the damage?", a, right, why }, see: asked(cut), tags }] });

/* ---------- the end ---------- */
/** Everything at once: the brain, the cord and every nerve. beat: how bright the wave of light that runs out from the brain is. */
const everything = (beat, u) => { put("bones", { g: 0.34 }); put("cortex", { s: 1, busy: 1.1 }); put("cerebellum stem", { s: 1, busy: 0.4 }); put("cord", { s: 1, glow: 0.55, dye: "#ffd27a" }); put("pns", { s: 1, glow: beat, dye: "#ffcf6a", spot: [0, lerp(1.75, -0.35, u), -0.02, 0.42] }); };
/** A light that runs the whole way down a wire, or up it, with a long tail. m: -1 for the left leg's. */
const runs = (k, u, dye, m = 1, size = 1) => { if (u <= 0 || u >= 1) return; const q = road6()[k], L = q.at.at(-1); for (let j = 0; j < 30; j++) { const p = u * L - j * 0.013; if (p > 0) { const [x, y, z] = along({ ...q, length: L }, p); w.over.add(x * m, y, z, (j ? 0.028 * (1 - j / 38) : 0.052) * size, dye, (j ? 0.6 : 1) * (1 - j / 31) * Math.min(1, u * 12, (1 - u) * 12)); } } };
const round = (dt, st) => {
  K = st.k; everything(0.55, 0.45); runs("down", (st.k - 0.08) / 0.3, DYE.down); runs("touch", (st.k - 0.36) / 0.32, DYE.touch); return body({ fit: 1.9 - 0.1 * ramp(st.sc.age, 0, 7), az: 178 + 1.2 * st.sc.age });
};
/** The last shot, which stays on behind the last words. An order goes down and a feeling comes back, over and over, while it slowly turns. */
const last = (dt, st) => {
  const a = st.age, u = (a % 7.2) / 7.2, T = st.T ?? 4; now.dust = 0.5; everything(0.62 + 0.14 * Math.sin(a * 1.1), lerp(0.1, 0.75, 0.5 - 0.5 * Math.cos(u * 6.283))); for (const m of [1, -1]) { runs("down", (u - 0.02) / 0.42, DYE.down, m, 1.1); runs("touch", (u - 0.48) / 0.46, DYE.touch, m, 1.1); }
  // It settles in the upper part, clear of the words below.
  const e = ramp(a, 0.6, T + 2.2), tallness = lerp(tall() ? 0.56 : 0.6, tall() ? 0.53 : 0.44, e) * size.H, mid = lerp(tall() ? 0.4 : 0.38, 0, e) * size.H + e * (72 + tallness / 2), metres = 1.84 / tallness;
  return shot([0, 0.885 + (mid - (size.H / 2 - now.lift)) * metres, -0.02], (1.84 / 2 / Math.tan((22 * Math.PI) / 180)) * (size.H / tallness), 186 + 2.4 * a, 3 + 4 * ramp(a, 0, 14), { fog: 0.05, tall: 1 });
};

export default {
  id: "damage", name: "When something’s cut",
  scenes: [
    { id: "two", name: "First cell or second?", beats: [
      { say: "Damage anywhere on the way down makes a muscle weak. What else you find tells you which cell has gone.", see: cells, tags: [on(FIRSTCELL, "First cell", 0, 0.2), on(SECONDCELL, "Second cell", 0, 0.34), on([-0.1, 0.27, 0], "Muscle", 0, 0.5)] },
      { say: "If it’s the first cell, the leg turns stiff, with brisk reflexes. The loops in the cord still work, but nothing is holding them back.", hold: 0.6, see: upper, tags: [on(() => onWire("down", atHeight("down", CORD)), "First cell, cut", 0, 0.1, 0.5), on([-0.11, 0.66, 0], "Stiff", 0, 0.3), on([-0.03, 1.138, -0.03], "Still working", 0, 0.55)] },
      { say: "Stroke an adult’s sole, and the big toe should go down. Here it goes up. That’s the **Babinski sign**.", hold: 1.6, move: 1.3, see: sole, tags: [[[-0.066, 0.012, 0.112], "Should go down", 0, (st) => reached(st, "should go") > 0 && reached(st, "goes up") < 0, [-0.066, 0.115, 0.1]], [[-0.066, 0.07, 0.108], "Goes up", 0, (st) => reached(st, "goes up") > 0.8, [-0.066, 0.115, 0.1]]] },
      { say: "If it’s the second cell, the muscle is floppy, with small or absent reflexes. It wastes and twitches, because it’s lost its only wire.", see: lower, tags: [on(() => onWire("down", TAIL), "Second cell, cut", 0, 0.1, 0.3), on([-0.105, 0.27, 0], "Floppy", 0, 0.34)] },
      { ask: { q: "Two days after a sudden injury to the cord in the chest, both legs are floppy with no reflexes. Does that rule out upper motor neuron damage?", a: ["Yes", "No"], right: 1, lead: "Exactly right.", why: "It’s **spinal shock**. Limbs can be floppy at first. The reflexes come back over days to weeks, and stiffness can follow." }, see: asked("chest", 0.3), tags: [[[-0.1, 0.66, 0], "Limp", 0, (st) => K > 0.7 && heard(st, "reflexes come") < 0], [[-0.1, 0.66, 0], "Reflexes back", 0, (st) => heard(st, "reflexes come") > 0.3 && heard(st, "stiffness") < -0.2], [[-0.1, 0.66, 0], "Stiff", 0, (st) => heard(st, "stiffness") > 0.1]] },
    ] },
    { id: "cut", name: "Cut it and see", beats: [
      { say: "Now try it yourself. Red goes down. Blue and green come up. Tap a place to cut.", toy: cutting, see },
    ] },
    patient("sam", "Sam’s foot", "fibula", [["Now four people to work out. Sam, 34, had a plaster cast on the lower right leg for six weeks. Now the right foot slaps down when they walk.", sam1, [on(() => posed([-0.09, 0.64, 0.01]), "Right leg", 0, 0.1)]], ["They can still push up onto tiptoe. The knee jerk is normal, and the top of the foot is a bit numb.", sam2, [on([-0.085, 0.3, -0.09], "Tiptoe: fine", 1, 0.12), on([-0.075, 0.46, 0.02], "Knee jerk: normal", 0, 0.48), on([-0.09, 0.05, 0.05], "A bit numb", 0, 0.74)]]], ["The left motor cortex", "The common fibular nerve", "The right half of the spinal cord"], 1, "The calf still works, and nothing is stiff or brisk. So it’s one nerve, squashed where it winds round the neck of the fibula. An L5 root problem can look similar, but it often weakens inversion too.", [[() => onWire("down", atHeight("down", 0.398)), "Neck of the fibula", 0, (st) => heard(st, "squashed") > 0 && K < 0.2], [[-0.105, 0.2, 0.01], "Foot drop", 0, () => K > 0.8]]),
    patient("priya", "Priya’s morning", "brain", [["Priya, 71, woke with a weak right arm and leg, and the right side of her mouth drooped.", priya1, [on(ARM[5], "Arm: weak", 0, 0.3), on(LEG[5], "Leg: weak", 0, 0.44), on([-0.03, 1.55, 0.05], "Mouth", 0, 0.7)]], ["It’s now three weeks later. The arm is stiffening, and the right knee jerk is brisk.", priya2, [on(ARM[5], "Stiffening", 0, 0.36), on([-0.09, 0.455, 0.0], "Brisk", 0, 0.68)]]], ["The left side of the brain", "The right side of the brain", "The spinal cord, at the chest"], 0, "The face is involved, so it’s above the cord. It’s all on the right, so it’s the left brain. Coming on overnight suggests a stroke, and on the day that’s a 999 call.", sides("Left: normal", "Right: weak", [[-0.03, 1.55, 0.05], "Mouth: weak", 0, () => K > 0.8])),
    patient("tom", "Tom’s injury", "half", [["Tom, 28, was stabbed in the back. His right leg is weak, and he can’t tell which way you’ve moved his right toes.", tom1, [on(LEG[4], "Weak", 0, 0.28), on(FOOT[1], "Position lost", 0, 0.58)]], ["But it’s the left leg that can’t feel a pin, or tell warm from cold.", tom2, [on(LEG[4], "Weak", 0), on(FOOT[1], "Position lost", 0), on(mirror(LEG)[6], "No pain or warmth", 1, 0.2)]]], ["The left half of the cord", "The right half of the cord", "Both sides of the cauda equina"], 1, "Movement and position go on the side of the injury. Pain and temperature go on the other, because they’d already crossed. It’s **Brown-Séquard syndrome**.", sides("Left: no pain", "Right: weak", [[0.17, 0.53, -0.02], "Left: no warmth", 1, () => K > 0.8], [[-0.1, 0.13, 0.03], "Position lost", 0, () => K > 0.8])),
    patient("aisha", "Aisha’s fall", "high", [["Aisha, 45, fell from a ladder this morning. Neither leg moves, and she feels nothing below the nipples.", aisha1, [on([-0.06, 1.285, -0.05], "Numb below here", 0, 0.66), on(LEG[5], "No movement", 0, 0.42)]], ["The legs are floppy, with no reflexes. Both arms are normal.", aisha2, [on(LEG[5], "Floppy", 0, 0.1), on(ARM[3], "Arms normal", 0, 0.6)]]], ["The whole cord, at the chest", "The nerves in both legs", "Both sides of the brain"], 0, "Everything is lost below one level, on both sides, and the arms are spared. The floppiness is spinal shock, so it doesn’t mean the nerves in the legs are damaged.", [[[-0.11, 1.46, 0], "Arms: normal", 0, (st) => K > 0.6 && heard(st, "the arms") > 0], [[-0.02, 1.315, -0.04], "All lost below", 0, (st) => K < 0.2 && heard(st, "below one level") > 0], [[-0.11, 0.62, -0.02], "Leg nerves: fine", 0, (st) => heard(st, "mean the nerves") > 0.1]]),
    { id: "done", name: "All the way round", beats: [
      { say: "You’ve followed an order down and a feeling up, and worked out what happens when each is cut.", see: round, tags: [on([-0.2, 0.75, -0.02], "Right", 0, 0, 0.3), on([0.2, 0.75, -0.02], "Left", 1, 0, 0.3)] },
      { say: "That’s the heart of a neurological examination.", end: true, move: 4, see: last },
    ] },
  ],
};
