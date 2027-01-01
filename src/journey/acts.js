// What each answer on the two rides shows. Every one is in step with what's being said, and seen from behind unless it says so.
import { C, put, now, ease, shot, tall, w } from "./stage.js";
import { above, atHeight, between, body, burst, drift, heard, legs, lit, onWire, piece, since, SLICE, snip, whole, wired } from "./answers.js";
import { add, HAND } from "./world.js";
import { hex } from "./gfx.js";
import { cable, posed, spread } from "./extras.js";
import { inCord, pain, touch } from "./roads";
import { faceWay, onFace, PAIN_IN, PAIN_OVER, TO_HORN, DYE } from "./rides.js";

const TM = touch.mark, PM = pain.mark, ORANGE = "#ff8a3c", flip = ([x, y, z]) => [-x, y, z];
/** Where a wire is at a height. side: -1 for the right leg's. */
const spotOn = (way, y, side = -1) => onWire(way, atHeight(way, y), side < 0 ? 1 : 0);
/** Somewhere on a limb, for a name beside it. */
const SIDE = { armR: [-0.285, 1.1, -0.03], legR: [-0.135, 0.42, -0.03], legL: [0.135, 0.42, -0.03], footR: [-0.1, 0.06, 0.02], brainL: [0.045, 1.665, -0.03] };
/** Lights one side of the brain. */
const half = (k, dye, only = 1) => put("lobes", { g: 0.34, half: 0, only, glow: 0.75 * k, dye });

/* ---------- down ---------- */
export const sides = {
  dip: 1, home: 1.7, early: 0.9, tagsAfter: 1, tags: [[SIDE.brainL, "Left brain", 1, (st) => !st.home], [SIDE.legR, "Right leg", 0, (st) => !st.home]],
  act(st) { const k = ease((st.since - 1.2) / 1.2); const v = body(); half(1, ORANGE); legs(0.15 + 0.85 * k, 0.1); whole("sixdownR", 1, { base: 1 }); lit("R", ORANGE, k); return v; },
};
export const relay = {
  tagsAfter: 1, tags: [[[-0.012, 1.632, -0.018], "Thalamus", 0, (st) => heard(st, "The purple") < 0.2], [[0.0165, 1.645, 0.004], "Basal ganglia", 1, (st) => heard(st, "The purple") > 0.1, [0.002, 1.662, 0.004]]],
  act(st) {
    const p = since(st, "The purple parts", 1), c = now.clock;
    put("thalamus", { s: 1, dye: C.touch, glow: 0.8 - 0.6 * p }); put("ganglia", { s: 1, dye: "#9a72d8", glow: 0.1 + 0.6 * p * (0.88 + 0.12 * Math.sin(c * 3)) }); put("stem", { g: 0.3 }); put("lobes", { g: 0.2 });
    // Feelings come up to it from below, and go on to the cortex.
    for (const m of [1, -1]) for (let i = 0; i < 16; i++) { const u = (c * 0.16 + i / 16 + (m > 0 ? 0 : 0.03)) % 1, a = i * 2.4, up = u < 0.5 ? u * 2 : u * 2 - 1, q = u < 0.5 ? [m * (0.005 + 0.007 * up), 1.585 + 0.043 * up, -0.016 + 0.004 * up] : [m * (0.012 + (0.012 + 0.014 * Math.cos(a)) * up), 1.63 + 0.06 * up, -0.012 + (-0.014 + 0.026 * Math.sin(a)) * up]; w.over.add(...q, 0.0026, DYE.touch, 0.8 * (1 - 0.75 * p) * Math.min(1, up * 6, (1 - up) * 6)); }
    return shot([0, 1.63, -0.004], (tall() ? 0.142 : 0.118) - 0.008 * ease(st.since / 10), drift(168, 7, 24), 24, { fog: 2 });
  },
};
const STROKE = 1.64, NECKCUT = 1.455;
export const stroke = {
  out: 2.6, tagsAfter: 1, when: (st) => heard(st, "low in the") > -0.2,
  tags: [[() => spotOn("down", STROKE), "Stroke", 1, (st) => heard(st, "a stroke") > 0.1], [SIDE.armR, "Right arm", 0, (st) => heard(st, "right arm") > -0.1], [SIDE.legR, "Right leg", 0, (st) => heard(st, "leg.") > -0.2]],
  act(st) { const v = body(), a = heard(st, "on the left"), dim = 1 - ease((a - 0.6) / 1.3), s = atHeight("down", STROKE); half(0.5 * dim + 0.12, ORANGE); legs(0.9 * dim, 0.5); snip("sixdownR", s, a); burst(onWire("down", s), a); lit("arm", ORANGE, dim); lit("R", ORANGE, dim); return v; },
};
export const levels = {
  out: 2.4, tagsAfter: 1,
  tags: [[() => flip(spotOn("down", NECKCUT)), "Injury on the left", 1, (st) => heard(st, "Above") < 0.3 || heard(st, "and below") > 0], [SIDE.legL, "Left: weak", 1, (st) => st.since > 3 && (heard(st, "Above") < 0.3 || heard(st, "and below") > 0.3)], [() => spotOn("down", STROKE), "Injury on the left", 1, (st) => heard(st, "Above") > 0.2 && heard(st, "and below") < 0], [SIDE.legR, "Right: weak", 0, (st) => heard(st, "Above") > 0.7 && heard(st, "and below") < 0]],
  act(st) {
    const v = body(), up = heard(st, "Above"), low = heard(st, "and below"), sL = atHeight("down", NECKCUT), sR = atHeight("down", STROKE), first = st.since - 2.2, gone = (a) => ease((a - 0.3) / 1.2);
    const L = low > 0 ? gone(low) : gone(first) * (1 - ease(up / 0.8)), R = gone(up) * (1 - ease(low / 0.8));
    legs(0.95 * (1 - R), 0.95 * (1 - L)); lit("R", ORANGE, 1 - R); lit("L", ORANGE, 1 - L);
    if (low > 0) snip("sixdownL", sL, low); else snip("sixdownL", sL, first, ease(up / 0.7)); snip("sixdownR", sR, up, ease(low / 0.7));
    burst(flip(onWire("down", sL)), low > 0 ? low : first); if (up > 0 && low < 0.3) burst(onWire("down", sR), up); return v;
  },
};
const view0 = (k) => above(0.041 + 0.013 * k, -0.0004 - 0.0036 * k);
export const horns = {
  out: 1.6, home: 1.2, tagsAfter: 1,
  tags: [[onFace(-0.56, -0.5), "Front horn", 0, (st) => st.since > 1.8], [onFace(-0.5, 0.5), "Back horn", 0, (st) => heard(st, "The back horn") > 0], [() => w.bench.R.G, "Dorsal root ganglion", 1, (st) => heard(st, "dorsal root") > 0, () => add(w.bench.R.G, [0.0012, 0, -0.0062])]],
  act(st) {
    const k = since(st, "The back horn", 1.6, 0.6), g = since(st, "dorsal root", 0.6), go = ease((st.since - 0.9) / 1.6), p = faceWay(TO_HORN, go), v = view0(k), b = 0.85 + 0.15 * Math.sin(now.clock * 3);
    put("trDown", { s: 1, glow: 0.8 - 0.6 * go, only: -1, dye: C.down }); put("hornFront", { s: 1, only: -1, glow: b * ease((go - 0.6) / 0.4) * (0.85 - 0.45 * k), dye: "#ff9a4c" }); put("hornBack", { s: 1, only: -1, glow: 0.8 * b * k, dye: C.touch }); put("drg", { glow: 0.85 * b * g, only: -1, dye: C.touch });
    w.over.add(...p, 0.0016, DYE.down, 0.9); w.dots.add(...p, 0.004, DYE.down, 0.45); return v;
  },
};
export const both = {
  out: 2.4, home: 1.7, tagsAfter: 1,
  tags: [[() => onWire("down", atHeight("down", 1.3)), "First cell", 1, (st) => st.since > 2 && heard(st, "Damage to") < 0], [() => onWire("down", atHeight("down", 0.98, 1)), "Second cell", 1, (st) => heard(st, "Damage to") > 0], [[-0.14, 0.66, -0.02], "Reflexes too brisk", 0, (st) => heard(st, "control is lost") > -0.2 && heard(st, "Damage to") < -0.3], [SIDE.legR, "Floppy and wasted", 0, (st) => heard(st, "muscle floppy") > 0]],
  act(st) {
    const v = body({ y: 0.845, az: 196, fit: 2.12 }), c = now.clock, two = heard(st, "Damage to"), loose = heard(st, "control is lost"), a = st.since - 2.2, back = ease(two / 0.8), cut = atHeight("down", 1.42), cut2 = atHeight("down", 0.9, 1), gone = ease((two - 0.9) / 1.6);
    piece("rideFirst", "down", 0, HAND, C.down); piece("rideSecond", "down", HAND, 99, "#ff9a3c");
    const g = a > 0 && back < 1; wired("rideFirst", 1, { gone: g ? cut : 99, wide: g ? 0.013 * ease(a / 0.35) * (1 - back) : 0.001, hot: g ? (0.35 + 1.3 * Math.exp(-a * 0.5)) * (1 - back) : 0, head: g ? a * 0.75 * (1 - back) : 0 }); burst(onWire("down", cut), a);
    const h = two > 0.5; wired("rideSecond", 1, { fire: back || a < 0.6 ? 1 : 0, gone: h ? cut2 : 99, wide: h ? 0.013 * ease((two - 0.5) / 0.35) : 0.001, hot: h ? 0.35 + 1.3 * Math.exp(-(two - 0.5) * 0.5) : 0, head: h ? (two - 0.5) * 0.9 : 0 }); burst(onWire("down", cut2), two - 0.5);
    // With nothing from the brain to hold it back, the loop between the muscle and the cord goes off again and again.
    let kick = 0; if (loose > -0.4 && two < 0.2) { const u = ((loose + 0.4) % 1.15) / 1.15, S = atHeight("down", 0.3, 1), at = (x) => onWire("down", HAND + 0.03 + (S - HAND - 0.03) * x); for (let j = 0; j < 9; j++) { const x = u * 2.3 - j * 0.035; if (x > 0 && x < 2) w.over.add(...at(x < 1 ? 1 - x : x - 1), 0.016 * (1 - j / 12), x < 1 ? DYE.touch : DYE.out, 0.8 * (1 - j / 10)); } kick = Math.exp(-(((u - 0.92) / 0.08) ** 2)) + Math.exp(-(((u + 0.08) / 0.08) ** 2)); }
    const meat = 1 - gone, twitch = heard(st, "twitchy") > -0.3 ? 0.55 * Math.max(0, Math.sin(c * 9) * Math.sin(c * 23 + 1)) : 0; put("calf tibialis shinMuscles", { g: 0.2 + 0.7 * meat, glow: 0.35 * meat + 0.5 * kick + twitch, dye: kick > 0.05 ? "#ff7d1c" : "#c8382c", only: -1 }); legs(0.25 + 0.6 * meat, 0.3); lit("R", ORANGE, kick * 0.9); return v;
  },
};
/** The other branch of the squashed nerve, down the side of the leg, as it is once nothing comes through: it's in one piece with the other nerves in the model, so it's drawn over. */
let branch = 0;
const silent = (k) => {
  if (!branch) { const P = w.parts.nerves.solid.geometry.getAttribute("position").array, line = []; for (let y = 0.372; y > 0.1; y -= 0.012) { const c = [0, 0, 0]; let n = 0; for (let i = 0; i < P.length; i += 3) if (P[i] < -0.1 && P[i + 2] > -0.052 && Math.abs(P[i + 1] - y) < 0.004) { c[0] += P[i]; c[1] += P[i + 1]; c[2] += P[i + 2]; n++; } if (n) line.push(c.map((v) => v / n)); } const pts = spread(line, 70), at = pts.map((_, i) => i * 0.004); cable("rideSilent", { pts, at }, 0.0032, "#4a4556", { fire: 0 }); branch = 1; }
  wired("rideSilent", k);
};
/** A leg in mid-step, with a foot that hangs: first its toes catch, and then the knee goes up high to clear them. */
const pose = { hip: 0, knee: 0, foot: 0 };
/** Where a point on the foot is once the ankle, the knee and the hip have bent. */
const toe = ([x, y, z]) => { const c = Math.cos(now.foot), q = Math.sin(now.foot), a = y - 0.0793, b = z + 0.0434; return posed([x, 0.0793 + c * a - q * b, -0.0434 + q * a + c * b]); };
export const drop = {
  out: 2.2, home: 2, tagsAfter: 1, tags: [[() => posed([-0.118, 0.37, -0.045]), "Nerve squashed", 1, (st) => st.since > 1.6 && heard(st, "so people") < -0.2], [() => toe([-0.1, 0.05, 0.06]), "Right foot", 0, (st) => st.since > 2.4 && heard(st, "so people") < -0.2]],
  act(st) {
    const fall = ease((st.since - 1.4) / 1.3), catches = heard(st, "toes catch"), high = ease((heard(st, "lift the knee") + 0.5) / 1.4), step = ease((catches + 0.9) / 1.1) * (1 - ease((heard(st, "so people") - 0.2) / 0.8)), c = now.clock;
    const bump = step * Math.max(0, 1 - Math.abs(catches - 0.35) / 0.35) * 0.05; pose.foot = 0.15 + 0.6 * fall - bump * 3; pose.hip = -0.76 * fall + 0.07 * step - 0.55 * high; pose.knee = 1.27 * fall - 0.14 * step + 0.6 * high + bump; Object.assign(now, pose);
    put("femur patella shin foot", { s: 1 }); put("pelvis", { g: 0.6 }); put("leftLeg", { g: 0.3 }); put("nerves", { s: 1, glow: 0.25, dye: "#ffcf6a" }); silent(fall); put("deepfib", { s: 1, glow: 0.95 * fall, dye: "#3a3644" }); put("tibialis", { s: 1, glow: 0.85 * fall, dye: "#6b5a68" }); put("calf shinMuscles quads hamstrings", { g: 0.3 });
    const q = posed([-0.118, 0.385, -0.047]); if (!high) { w.over.add(...q, 0.03, C_RED, 0.5 + 0.2 * Math.sin(c * 5)); }
    // The floor, which the toes catch on.
    for (let i = 0; i <= 60; i++) { const z = -0.5 + i / 60, d = Math.exp(-(((z - 0.1) / 0.3) ** 2)); w.dots.add(-0.08, -0.012, z, 0.014, C_FLOOR, 0.35 * d); } if (step > 0.3 && catches > 0) { const k = Math.exp(-catches * 1.6); w.over.add(...toe([-0.08, 0.008, 0.128]), 0.05, C_WARM, 0.8 * k); }
    return shot([-0.08, tall() ? 0.47 : 0.45, 0.1], 1.4, drift(264, 6, 26), 4, { fog: 0.1, fit: 1.12, wide: 0.66 });
  },
  back(k) { k = ease((k - 0.45) / 0.55); for (const n of ["hip", "knee", "foot"]) now[n] += (pose[n] - now[n]) * k; },
};
const C_RED = hex("#ff4a3a"), C_FLOOR = hex("#7d8cff"), C_WARM = hex("#ffb060");

/* ---------- up ---------- */
const INL = 1.03;
export const feels = {
  out: 2.3, home: 2.2, early: 2.1, tagsAfter: 1, tags: [[SIDE.brainL, "Left brain", 1, (st) => !st.home], [SIDE.footR, "Right foot", 0, (st) => !st.home]],
  act(st) {
    const v = body({ az: 222 }), k = ease((st.since - 1) / 1.2); half(0.15 + 0.6 * k, C.touch); put("sensory", { g: 0.5, only: 1, glow: 1.3 * k * (0.85 + 0.15 * Math.sin(now.clock * 3)), dye: C.touch }); legs(0.9, 0.1);
    piece("rideTouchIn", "touch", 0, atHeight("touch", INL), C.touch); piece("ridePainIn", "pain", 0, atHeight("pain", INL), C.pain, { speed: 0.4 }); wired("rideTouchIn"); wired("ridePainIn");
    const q = (now.clock * 0.6) % 1; w.over.add(-0.0605, 0.01, 0.07, 0.03 + 0.06 * q, DYE.pain, 1 - q); return v;
  },
};
/** The pain's second cell goes over to the left, on the cut face. The touch waits. */
export const crosses = {
  out: 1.2, home: 1, tagsAfter: 1,
  tags: [[onFace(-1.08, 0), "Right", 0, (st) => heard(st, "that one crosses") < 2.5], [onFace(1.08, 0), "Left", 1], [onFace(-0.52, 0.55), "Back horn", 0, (st) => heard(st, "second cell") > -0.6 && heard(st, "that one") < 0.4]],
  act(st, dt, view) {
    const a = ease((st.since - 0.7) / 1.8), over = ease((heard(st, "that one crosses") + 0.1) / 2.6), c = now.clock, v = above(0.044, -0.0004, 72), b = 0.85 + 0.15 * Math.sin(c * 3);
    const P = over > 0 ? faceWay(PAIN_OVER, over) : faceWay(PAIN_IN, a), trail = (way, k) => { for (let i = 0; i <= 50; i++) { const u = i / 50; if (u > k) break; const p = faceWay(way, u); w.over.add(...p, 0.0005, DYE.pain, 0.5 + 0.4 * Math.exp(-(((u - ((c * 0.7) % 1.3)) / 0.1) ** 2))); } };
    put("rootBack", { glow: 0.3, only: -1 }); put("hornBack", { s: 1, only: -1, glow: 0.75 * b * ease((a - 0.6) / 0.4) * (1 - 0.6 * over), dye: C.pain }); put("trPain", { s: 1, only: 1, glow: 0.75 * b * ease((over - 0.8) / 0.2), dye: C.pain });
    trail(PAIN_IN, a); if (over > 0) trail(PAIN_OVER, over); w.over.add(...P, 0.0015, DYE.pain, 0.9); w.dots.add(...P, 0.004, DYE.pain, 0.45);
    const t = inCord(SLICE - 0.0035, -0.64, 0.88); w.over.add(...t, 0.0014, DYE.touch, 0.75); w.dots.add(...t, 0.0036, DYE.touch, 0.35); return v;
  },
};
const HALF = 1.3;
/** The right half of the cord is cut. What came from the left leg stops there, and so does the right leg's touch. */
export const halfCut = {
  out: 2.4, tagsAfter: 1,
  tags: [[() => spotOn("pain", HALF, 1), "Cut here", 0, (st) => st.since > 1.6], [SIDE.legL, "No pain", 1, (st) => st.since > 4], [SIDE.legR, "No fine touch", 0, (st) => heard(st, "Fine touch") > 0.4]],
  act(st) {
    const v = body(), a = st.since - 2.2, f = heard(st, "Fine touch"), sP = atHeight("pain", HALF), sT = atHeight("touch", HALF), lostP = ease((a - 0.8) / 1.6), lostT = ease((f - 0.2) / 1.2);
    legs(0.4, 0.4); snip("sixpainL", sP, a); snip("sixtouchR", sT, a > 0 ? Math.max(0.01, f > 0 ? f : 0.01) : -1); whole("sixpainR", 0.4, { base: 0.4 }); whole("sixtouchL", 0.4, { base: 0.4 });
    burst(flip(onWire("pain", sP)), a); if (f > 0) burst(onWire("touch", sT), f, 0.7); lit("L", C.pain, 1 - lostP); lit("R", C.touch, 1 - lostT); half(0.05, C.touch, -1); return v;
  },
};
/** The pain's wire is drawn to one side of where it is in life. Here it's bent in to meet its cell, in the lower outer part of the thalamus. */
const toCell = (p, s) => { const a = touch.pts[touch.at.findIndex((x) => x >= TM.thalamus)], q = onWire("pain", PM.thalamus), k = Math.exp(-(((s - PM.thalamus) / 0.028) ** 2)); return p.map((v, i) => v + (a[i] + [0.004, -0.0035, -0.001][i] - q[i]) * k); };
/** Three cells, one after another, on each of the two roads. */
export const three = {
  dip: 1, home: 2, tagsAfter: 1,
  tags: [[() => spotOn("touch", 0.62), "First cell", 1, (st) => st.since > 1.6 && heard(st, "one from there") < 0.3], [() => [0.045, 1.35, -0.06], "Second cell", 1, (st) => heard(st, "one from there") > 0.2 && heard(st, "and one from") < 0.3], [() => [0.035, 1.672, -0.03], "Third cell", 1, (st) => heard(st, "and one from") > 0.3]],
  act(st) {
    const two = since(st, "one from there", 1), tri = since(st, "and one from", 1), k2 = ease((heard(st, "one from there") + 0.6) / 2.6), k3 = ease((heard(st, "and one from") + 0.6) / 2.4), touchEnd = touch.length, painEnd = pain.length;
    const low = body({ head: 0.3 }), mid = shot([0, 1.38, -0.03], 1, drift(182, 4, 26), 5, { fog: 0.1, fit: 0.86 }), top = shot([0.006, 1.625, -0.02], 0.5, drift(172, 5, 26), 8, { fog: 0.2, fit: 0.3 });
    const show = [["A", 0, TM.gracile, 0, PM.horn], ["B", TM.gracile, TM.thalamus, PM.horn, PM.thalamus], ["C", TM.thalamus, touchEnd, PM.thalamus, painEnd]], on = [1, two, tri], weight = [1 - 0.6 * two, 1 - 0.6 * tri, 1];
    show.forEach(([n, a, b, c, d], i) => { piece("rideT" + n, "touch", a + (i ? 0.004 : 0), b - 0.004, C.touch); piece("rideP" + n, "pain", c + (i ? 0.004 : 0), d - 0.004, C.pain, { speed: 0.5, bend: toCell }); wired("rideT" + n, on[i] > 0.01 ? on[i] : 0, { base: weight[i] * 1.1 }); wired("rideP" + n, on[i] > 0.01 ? on[i] : 0, { base: weight[i] * 1.1 }); });
    legs(0.3, 0.1); put("thalamus", { g: 0.7, only: 1, glow: 0.7 * two, dye: "#ffd27a" }); put("sensory", { g: 0.3, only: 1, glow: 0.8 * tri, dye: C.touch });
    return between(between(low, mid, k2), top, k3);
  },
};
