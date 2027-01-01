// The places the ride goes through: the real parts from the 3D body, and the cells and fibres drawn among them.
import * as T from "three";
import { along, inCord, kick, L5, motor, MOTOR_CREST, other, pain, SENSORY_CREST, stretch, toShin, touch } from "./roads";
import { backdrop, dice, Dots, dust, fibres, hex, tissue, tubes, wire, V } from "./gfx.js";
import { benches } from "./bench.js";

export const C = { down: "#ff4327", out: "#ff7d1c", touch: "#3e9bff", pain: "#2fd08a", tissue: "#c87c86", rim: "#ff9e9a", myelin: "#f6dfc4" };
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const mix = (p, q, k) => add(p, sub(q, p), k);
const len = (p) => Math.hypot(...p);
const unit = (p) => { const l = len(p) || 1; return p.map((v) => v / l); };
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

/* ---------- your road ---------- */
export const M = motor.mark, S = toShin.mark;
/** The gap between the first cell and the second. */
export const GAP = len(sub(toShin.pts[0], motor.pts.at(-1)));
export const HAND = motor.length, SECOND = motor.length + GAP, END = SECOND + toShin.length;
const UP = unit(sub(motor.pts[0], along(motor, 0.012)));
/** The point so far along the whole road. Before the start it goes straight up out of the brain. */
export function road(s) {
  if (s < 0) return add(motor.pts[0], UP, -s);
  if (s <= HAND) return along(motor, s);
  if (s < SECOND) return mix(motor.pts.at(-1), toShin.pts[0], (s - HAND) / GAP);
  if (s <= END) return along(toShin, s - SECOND);
  return add(toShin.pts.at(-1), [0, -1, 0], s - END);
}
export { UP, add, sub, mix, len, unit, ease };

/** How far each side of the middle the touch and the pain are drawn, so far up. */
export const apart = (s) => (0.0011 + 0.0034 * (1 - ease((s - touch.mark.enters + 0.24) / 0.2))) * (1 - ease((s - touch.mark.root + 0.004) / 0.008)) + 0.0009 * ease((s - touch.mark.medulla + 0.012) / 0.01) * (1 - ease((s - touch.length + 0.05) / 0.03));
export function build(geo) {
  const scene = new T.Scene(); scene.add(backdrop());
  const parts = {};
  const LIMB = "(p.x < 0.0 ? smoothstep(0.112, 0.074, p.y) : 0.0)";
  /** A part of the body. It can be shown solid, like flesh, or as glass, or fade from one to the other. */
  const part = (name, col, rim, o = {}) => {
    const p = { name, side: o.side ?? 0, now: { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, want: {}, dye: hex(rim), base: { near: o.near ?? 0.004, keep: 1.35 } };
    const make = (glass) => {
      const m = new T.Mesh(geo[name], tissue(glass ? (o.gcol ?? col) : col, glass ? (o.grim ?? rim) : rim, { ...o, glass, clear: o.clear ?? 0.012 }));
      m.frustumCulled = false; m.renderOrder = glass ? 2 : 0; m.visible = false; m.userData.part = name; scene.add(m);
      return m;
    };
    p.solid = make(false); p.glass = make(true); p.solid.userData.solid = true;
    return (parts[name] = p);
  };
  const flesh = ["#e8a99b", "#ffbcaa"], stem = ["#d6a88c", "#ffd2b0"], bone = ["#e4d8c2", "#ffeed2"];
  const white = "#d8bfa6"; // what's under the folded layer
  const boneGlass = { gcol: "#6f86b8", grim: "#b9ccf2", clear: 0.008, wet: 0.25, crisp: 2.2 };
  for (const n of ["frontal", "parietal", "temporal", "occipital", "motor", "sensory"]) part(n, ...flesh, { near: 0.007, clear: 0.01, inside: white, split: true });
  part("deep", ...flesh, { near: 0.006, inside: white, split: true }); part("hippocampus", "#c08a5a", "#ffd79a", { near: 0.004 });
  part("callosum", "#e2c6ae", "#ffe2c4", { near: 0.006, inside: "#ead4be" });
  part("ganglia", "#8a62b8", "#c9a4ff"); part("thalamus", "#b5706e", "#ffb0a2");
  part("hypothalamus", "#a8803a", "#ffd98a", { near: 0.003 }); part("pituitary", "#a8803a", "#ffd98a", { near: 0.003 });
  part("ventricles", "#2f7f8c", "#8fe8f2", { near: 0.004, clear: 0.05 });
  part("cerebellum", "#d88f84", "#ffb2a2", { near: 0.008, inside: white });
  const milk = { gcol: "#ff9c86", grim: "#ff9f86", inside: "#e6c6aa" };
  part("midbrain", ...stem, milk); part("pons", ...stem, milk); part("medulla", ...stem, { ...milk, near: 0.003 });
  for (let i = 1; i <= 12; i++) part("cn" + i, "#d8a546", "#ffd98a", { near: 0.003, clear: 0.05, nerve: 0.5 });
  part("cord", "#dcbc9e", "#ffd2b4", { gcol: "#ff9c86", near: 0.0022, clear: 0.02 });
  part("spine", ...bone, boneGlass); part("pelvis", ...bone, { ...boneGlass, near: 0.02 });
  for (const n of ["skull", "skeleton", "leftLeg"]) part(n, ...bone, { ...boneGlass, crisp: n === "skull" ? 1 : 2.2, near: 0.02, foot: undefined });
  part("roots", "#d8a546", "#ffd28a", { near: 0.004, clear: 0.03, nerve: 0.5 });
  for (const n of ["chain", "trunkNerves", "armNerves"]) part(n, "#d8a546", "#ffd28a", { near: 0.004, clear: 0.09, nerve: 0.7 });
  part("legNerves", "#d8a546", "#ffd28a", { near: 0.004, clear: 0.09, nerve: 0.7, foot: LIMB });
  part("femur", ...bone, { ...boneGlass, near: 0.02, foot: LIMB, hip: "1.0" }); part("patella", ...bone, { ...boneGlass, near: 0.01, foot: LIMB });
  part("shin", ...bone, { ...boneGlass, near: 0.008, foot: LIMB }); part("foot", ...bone, { ...boneGlass, near: 0.01, foot: "1.0" });
  const meat = { gcol: "#b83a38", grim: "#e0655c", clear: 0.055, near: 0.02 };
  part("tibialis", "#a8382f", "#ff8a6a", { ...meat, near: 0.006, foot: LIMB, muscle: true });
  for (const n of ["calf", "shinMuscles", "toe"]) part(n, "#a8382f", "#ff8a6a", { ...meat, foot: LIMB });
  part("quads", "#a8382f", "#ff8a6a", { ...meat, foot: LIMB, thigh: true }); part("hamstrings", "#a8382f", "#ff8a6a", { ...meat, foot: LIMB, thigh: true, hip: "smoothstep(0.84, 0.68, at.y)" });
  for (const n of ["buttock", "deltoid", "biceps", "triceps", "diaphragm"]) part(n, "#a8382f", "#ff8a6a", meat);
  part("nerves", "#d8a546", "#ffd28a", { near: 0.006, clear: 0.05, nerve: 0.6, foot: LIMB }); part("deepfib", "#d8a546", "#ffd28a", { near: 0.006, clear: 0.05, nerve: 0.6, foot: LIMB });

  const r = dice(11);
  const wob = (k) => [(r() - 0.5) * k, (r() - 0.5) * k, (r() - 0.5) * k];
  const line = {};

  /* ---------- the bundle you're in: from the whole strip, down to where it crosses ---------- */
  // How wide the bundle is on the way.
  const girth = (s) => { const K = [[0, 0.004], [M.capsule, 0.0036], [M.midbrain, 0.0034], [M.pons, 0.0036], [M.pyramid, 0.0019], [M.cross, 0.0015], [M.cord, 0.0015], [HAND, 0.0012]]; for (let i = 1; i < K.length; i++) if (s <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * ((s - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return 0.0012; };
  const walk = (p, from, to, step, f) => { const n = Math.max(2, Math.ceil((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => { const s = from + ((to - from) * i) / n; return f(along(p, s), s); }); };
  const strand = (crest, seed) => {
    const [a, rad] = [r() * 6.283, Math.sqrt(0.12 + 0.88 * r())];
    const by = sub(crest, motor.pts[0]);
    return (p, s) => { const k = Math.min(1, s / 0.075), e = (1 - k) ** 1.5, g = girth(s) * rad * (0.15 + 0.85 * k), t = a + s * 9 + seed; return [p[0] + by[0] * e + Math.cos(t) * g, p[1] + by[1] * e + Math.sin(t * 0.7) * g * 0.5, p[2] + by[2] * e + Math.sin(t) * g]; };
  };
  const left = [], right = [], stay = [];
  MOTOR_CREST.forEach((c, i) => {
    for (let j = 0; j < 6; j++) {
      const f = strand(add(other(c), wob(0.004)), i + j);
      const goes = (i + j) % 9 !== 4; // About nine in ten cross.
      const to = goes ? M.cord + 0.002 : M.pyramid + 0.006;
      const pts = walk(motor, 0.003, to, 0.0022, f);
      const o = { wide: 0.00016, col: C.down, seed: r(), at: pts.map((_, k) => 0.003 + ((to - 0.003) * k) / (pts.length - 1)) };
      left.push({ ...o, pts });
      right.push({ ...o, seed: r(), pts: pts.map(other) });
      if (!goes) {
        const [sd, bk] = [0.1 + 0.12 * r(), -0.72 - 0.12 * r()], from = pts.at(-1);
        const on = Array.from({ length: 40 }, (_, k) => { const y = 1.53 - k * 0.0065; return k ? inCord(y, sd, bk) : mix(from, inCord(1.533, sd, bk), 0.5); });
        for (const m of [1, -1]) stay.push({ ...o, seed: r(), at: undefined, pts: [from, ...on].map((p) => (m > 0 ? p : other(p))), tail: 0.05 });
      }
    }
  });
  const show = (name, list, o) => { const m = (line[name] = fibres(list, o)); m.visible = false; m.material.uniforms.uShow.value = 0; m.userData.want = 0; m.userData.base = o.base ?? 0.12; scene.add(m); return m; };
  show("left", left, { base: 0.2, speed: 0.06, gap: 0.09, long: 0.012, fire: 0.45 });
  show("right", right, { base: 0.13, speed: 0.06, gap: 0.09, long: 0.012, fire: 0.2 });
  show("stay", stay, { base: 0.16, speed: 0.06, gap: 0.09, long: 0.012, fire: 0.4 });

  /* ---------- the cord: the way down on both sides, and feeling on its way up ---------- */
  const bundle = (p, n, wide, spread, col, sides = [1, -1], from = 0, to = p.length, step = 0.004) => {
    const list = [];
    for (let i = 0; i < n; i++) {
      const [a, k] = [r() * 6.283, Math.sqrt(r())], g = [Math.cos(a) * k, Math.sin(a) * k];
      for (const m of sides) {
        const pts = walk(p, from, to, step, (q, s) => { const w = spread(s); return [q[0] + g[0] * w, q[1] + g[1] * w * 0.3, q[2] + g[1] * w]; });
        list.push({ pts: m > 0 ? pts : pts.map(other), at: pts.map((_, j) => from + ((to - from) * j) / (pts.length - 1)), wide, col, seed: r(), fade: 0.006 });
      }
    }
    return list;
  };
  const flat = (w) => () => w;
  const tail = (a) => (a.forEach((f) => delete f.fade), a);
  show("cordDown", bundle(motor, 26, 0.00016, flat(0.0013), C.down, [1, -1], M.cord, HAND - 0.004), { base: 0.17, speed: 0.07, gap: 0.12, long: 0.012, fire: 0.35 });
  const up = (mark) => (s) => (s > mark - 0.02 ? 0.0011 + Math.max(0, s - mark) * 0.05 : 0.0011);
  show("touch", [...bundle(touch, 20, 0.00015, up(touch.mark.thalamus), C.touch, [1, -1], touch.mark.root, touch.length)], { base: 0.13, speed: 0.11, gap: 0.09, long: 0.012, fire: 0.6 });
  show("pain", [...bundle(pain, 16, 0.00015, up(pain.mark.thalamus), C.pain, [1, -1], pain.mark.horn, pain.length)], { base: 0.13, speed: 0.045, gap: 0.09, long: 0.01, fire: 0.5 });
  // Feeling fans out from the thalamus over the strip behind yours.
  {
    const list = [];
    SENSORY_CREST.forEach((c, i) => { for (let j = 0; j < 3; j++) for (const m of [1, -1]) {
      const end = add(other(c), wob(0.004)), start = add(along(touch, touch.mark.thalamus), wob(0.004));
      const mid = add(mix(start, end, 0.42), [0.006 * (1 - i / 26), 0.008, 0]);
      const pts = Array.from({ length: 22 }, (_, k) => { const t = k / 21; return mix(mix(start, mid, t), mix(mid, end, t), t); });
      list.push({ pts: m > 0 ? pts : pts.map(other), wide: 0.00013, col: j ? C.touch : C.pain, seed: r(), fade: 0.008 });
    } });
    show("feel", tail(list), { base: 0.09, speed: 0.07, gap: 0.06, long: 0.01, fire: 0.5 });
  }

  /* ---------- the grey matter in the cord, cut to the shape of a butterfly ---------- */
  {
    const H = [[0.05, -0.02], [0.24, -0.1], [0.3, -0.34], [0.36, -0.62], [0.56, -0.66], [0.66, -0.4], [0.6, -0.12], [0.55, 0.15], [0.52, 0.42], [0.5, 0.68], [0.36, 0.74], [0.3, 0.5], [0.24, 0.24], [0.05, 0.1]];
    const ring = [...H, ...[...H].reverse().map(([a, b]) => [-a, b])];
    const [pos, ix] = [[], []], ys = Array.from({ length: 220 }, (_, i) => 1.53 - i * 0.00195);
    ys.forEach((y, i) => ring.forEach(([a, b], k) => { pos.push(...inCord(y, a, b)); if (i < ys.length - 1) { const n = ring.length, [p, q] = [i * n + k, i * n + ((k + 1) % n)]; ix.push(p, q, p + n, q, q + n, p + n); } }));
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(1), 1)); g.setIndex(ix); g.computeVertexNormals();
    geo.grey = g;
    part("grey", "#b8587c", "#ff9cc0", { clear: 0.012, near: 0.0014 });
  }

  /* ---------- cells ---------- */
  /** An arm that wanders, thins and branches. Points run from its tip to the cell, so incoming signals run that way. */
  const arm = (from, dir, long, r0, depth, out, base = 0, turn = [0, 0, 0], flare = 0.2) => {
    const n = Math.max(6, Math.round(long / 0.00028)); const pts = [from]; let d = unit(dir), p = from;
    const bend = wob(0.55);
    for (let i = 1; i <= n; i++) { d = unit(add(add(add(d, bend, 1 / n), turn, 2 / n), wob(0.34))); p = add(p, d, long / n); pts.push(p); }
    if (n < 12 || r0 > 0.0002) pts.splice(0, pts.length, ...new T.CatmullRomCurve3(pts.map(V), false, "centripetal").getPoints(n * 2).map((v) => v.toArray()));
    // A little wider where it leaves the cell or the branch before, uneven along its length, and closed at its tip.
    out.push({ pts, r: (k) => r0 * (1 - 0.72 * k) * (1 + flare * Math.exp(-k * 14)) * (1 + 0.06 * Math.sin(k * 23 + base * 900) * Math.sin(Math.PI * k)) * (depth ? 1 - 0.14 * ease((k - 0.93) / 0.07) : k < 0.999 ? 1 : 0.05), from: base });
    if (depth) for (let b = 0; b < 2; b++) { const n = pts.length - 1, i = Math.round(n * (b ? 1 : 0.55 + 0.25 * r())); const q = pts[i], w = unit(sub(q, pts[i - 1])); arm(b ? add(q, w, -0.05 * long) : q, b ? w : add(w, wob(0.5)), long * 0.62, r0 * (1 - 0.72 * (i / n)) * (b ? 1 : 0.85), depth - 1, out, base + (long * i) / n, wob(1.3), b ? 0 : 0.1); }
    return out;
  };
  /** How far inside (below 0) or outside the joined-up shape of a body and the roots of its arms a point is. They run into each other smoothly, as they do in life. */
  const bodyOf = (at, big, up, point, arms, lead) => {
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), V(up)).invert(), v = new T.Vector3(), soft = big * 0.42, limbs = [];
    for (const a of [...arms.filter((a) => !a.from), ...lead]) { const n = a.pts.length, out = []; for (let i = 0; i < n; i += lead.includes(a) ? 1 : 2) { out.push([sub(a.pts[i], at), a.r(i / (n - 1), 0)]); if (len(out.at(-1)[0]) > big * 2.6) break; } limbs.push(out.slice(1).map((x, i) => [...out[i], ...x])); }
    return (x, y, z, sunk = 1) => {
      v.set(x, y, z).applyQuaternion(q); const far = v.length() || 1e-9, k = v.y / far, turn = Math.atan2(v.z, v.x);
      let d = far - big * (point ? 0.98 + 0.2 * k * k * Math.sign(k) + 0.03 * Math.cos(turn * 3) * (1 - k * k) : 1 + 0.05 * Math.sin(turn * 4 + k * 3) * (1 - k * k));
      // Further out the skin sinks into the arm, which carries on by itself.
      const sink = sunk * big * 0.06 * ease((far / big - 1.7) / 0.45);
      for (const leg of limbs) {
        let e = 9;
        for (const [a, ra, b, rb] of leg) {
          const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [px, py, pz] = [x - a[0], y - a[1], z - a[2]], t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
          e = Math.min(e, Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t));
        }
        e += sink; const h = Math.max(soft - Math.abs(d - e), 0) / soft;
        d = Math.min(d, e) - h * h * soft * 0.25;
      }
      return d;
    };
  };
  const flat1 = (g) => g.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(1), 1));
  const soma = (at, big, field) => {
    const g = new T.SphereGeometry(1, 84, 60), p = g.getAttribute("position"), n = g.getAttribute("normal"), most = big * 2.2, h = big * 0.1;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; let t = big * 0.6;
      for (let k = 0; k < 14; k++) { const d = field(x * t, y * t, z * t); t = Math.min(most, t - d * 0.9); if (Math.abs(d) < big * 0.002 || t === most) break; }
      const [X, Y, Z] = [x * t, y * t, z * t], m = unit([field(X + h, Y, Z, 0) - field(X - h, Y, Z, 0), field(X, Y + h, Z, 0) - field(X, Y - h, Z, 0), field(X, Y, Z + h, 0) - field(X, Y, Z - h, 0)]);
      p.setXYZ(i, at[0] + X, at[1] + Y, at[2] + Z); n.setXYZ(i, ...m);
    }
    flat1(g); return g;
  };
  /** lead: the start of its own fibre, if that isn't one of the arms. */
  const cell = (at, big, up, arms, dye, pale, point, lead = []) => {
    // Within the body they're a touch thinner than its skin, so that the two never show through each other.
    const tuck = (a) => { const n = a.pts.length - 1, far = a.pts.map((p) => len(sub(p, at)) / big); return { ...a, r: (k, s) => a.r(k, s) * (0.9 + 0.1 * ease((far[Math.round(k * n)] - 1.7) / 0.4)) }; };
    const g = tubes([...arms, ...lead].map(tuck), 10); flat1(g);
    const mat = tissue(pale, dye, { near: 0.0012, core: [...at, big * 0.4] });
    const meshes = [g, soma(at, big, bodyOf(at, big, up, point, arms, lead))].map((x) => { const m = new T.Mesh(x, mat); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
    // Pushes from other cells, on their way in along the arms.
    const push = fibres(arms.map((a) => ({ pts: [...a.pts].reverse(), wide: a.r(0) * 1.7, col: dye, seed: r() })), { base: 0, speed: 0.006, gap: 0.006, long: 0.0012, fire: 0.6, near: 0.0008 });
    push.visible = false; scene.add(push);
    return { mat, meshes, push, at, want: 0 };
  };
  const start = motor.pts[0];
  const arms = [];
  arm(add(start, UP, 0.0009), UP, 0.0062, 0.00042, 2, arms);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; const side = unit([Math.cos(a), -0.25, Math.sin(a)]); arm(add(start, side, 0.0006), side, 0.003 + r() * 0.0015, 0.00026, 2, arms); }
  const first = cell(start, 0.00095, UP, arms, C.down, "#eea892", 1, [{ pts: walk(motor, 0, 0.0034, 0.0002, (p) => p), r: (k) => 0.00017 + 0.00052 * (1 - ease(k / 0.62)) }]);
  const c2 = toShin.pts[0], arms2 = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.3, side = unit([Math.cos(a), r() - 0.35, Math.sin(a)]); arm(add(c2, side, 0.00025), side, 0.0011 + r() * 0.0007, 0.00012, 2, arms2); }
  const second = cell(c2, 0.00042, [0, 1, 0], arms2, C.out, "#f0b27c", 0, [{ pts: walk(toShin, 0, 0.0018, 0.0001, (p) => p), r: (k) => 0.00007 + 0.00024 * (1 - ease(k / 0.6)) }]);
  // Its neighbours, all doing something.
  const crowd = [], bodies = [];
  const seat = (p, u, k, col) => { bodies.push({ p, r: 0.0011 * k, col: hex(col), seed: r() }); const list = []; arm(p, u, 0.005 * k, 0.00016 * k, 1, list); for (let i = 0; i < 4; i++) arm(p, add(wob(2), u, -0.3), 0.0026 * k, 0.00012 * k, 1, list); list.push({ pts: Array.from({ length: 14 }, (_, i) => add(add(p, u, -0.0014 * i * k), wob(0.0003))), r: () => 0.0001 * k });
    for (const a of list) crowd.push({ pts: a.pts, wide: a.r(0) * 1.2, col, seed: r(), tail: 0.0018 }); };
  for (let i = 0; i < 64; i++) { const p = add(start, [(r() - 0.42) * 0.016, (r() - 0.6) * 0.012, (r() - 0.5) * 0.034]); if (len(sub(p, start)) > 0.0034) seat(p, unit(add(UP, wob(0.3))), 0.5 + r() * 0.6, r() < 0.5 ? "#ff8f7a" : "#ffb48c"); }
  for (let i = 0; i < 26; i++) { const y = L5 + (r() - 0.5) * 0.02; const p = inCord(y, -(0.38 + r() * 0.2), -(0.25 + r() * 0.35)); if (len(sub(p, c2)) > 0.0011) seat(p, unit(wob(1)), 0.24, "#ffb060"); }
  show("crowd", crowd, { base: 0.22, speed: 0.011, gap: 0.012, long: 0.002, fire: 0.45, near: 0.0012 });
  // Near the big cell, its neighbours are kept from crossing in front of it.
  line.crowd.onBeforeRender = (_, __, cam) => { const d = cam.position.distanceTo(V(start)); line.crowd.material.uniforms.uNear.value = 0.0012 + Math.max(0, d * 1.05 - 0.0012) * (1 - ease((d - 0.03) / 0.03)); };

  /* ---------- your own fibre ---------- */
  /** Points along a wrapped fibre, closest together at the gaps in the wrapping, where its shape changes. */
  const beads = (p, from, to, gap) => { const at = [from, ...[0.00002, 0.00006, 0.00013, 0.00022, 0.00034].map((d) => from + d)], on = at.at(-1); for (let k = Math.floor(from / gap); k * gap < to; k++) for (const f of [0, 0.03, 0.044, 0.058, 0.074, 0.11, 0.5, 0.89, 0.926, 0.942, 0.956, 0.97]) { const s = (k + f) * gap; if (s > on + 0.00002 && s < to - 0.00002) at.push(s); } at.push(to); return { pts: at.map((s) => along(p, s)), at }; };
  const mine = wire(tubes([{ ...beads(motor, 0.0027, HAND - 0.00004, 0.004), r: (k, s) => 0.00026 * Math.min(1, Math.sqrt(1 - (1 - Math.min(1, (s - 0.00268) / 0.00036)) ** 2), 0.3 + (HAND - s) / 0.0022) }], 12), C.down, { gap: 0.004, near: 0.0016 });
  scene.add(mine);
  // The nerve thickens as you pull back from it, so that it still shows from further away.
  const legR = (k, s) => (0.00013 + 0.00013 * ease((s - 0.0018) / 0.012)) * Math.sqrt(1 - (1 - Math.min(1, (s - 0.00128) / 0.00025)) ** 2) + 0.00125 * ease((s - 0.01) / 0.16);
  const next = wire(tubes([{ ...beads(toShin, 0.0013, toShin.length - 0.004, 0.009), r: legR }], 12), C.out, { gap: 0.009, near: 0.004, long: 0.02 });
  scene.add(next);

  /* ---------- where the first cell hands over: the end of its fibre, by an arm of the next ---------- */
  const bud = add(motor.pts.at(-1), unit(sub(c2, motor.pts.at(-1))), 0.00006);
  {
    const g = new T.SphereGeometry(0.00019, 28, 20); g.translate(...bud); g.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(1), 1));
    geo.bud = g; part("bud", "#f0b8a0", C.down, { near: 0.0006, always: true });
  }

  /* ---------- the end of the road: the fibre splits up over the muscle ---------- */
  const tip = toShin.pts.at(-1), twigs = [], ends = [];
  for (let i = 0; i < 16; i++) {
    const a = add(along(toShin, toShin.length - 0.03 + (i % 5) * 0.005), [0, 0, 0]);
    const e = add(tip, [(r() - 0.5) * 0.017, (r() - 0.62) * 0.085, (r() - 0.1) * 0.012]);
    ends.push(e);
    const m = add(mix(a, e, 0.5), wob(0.006));
    twigs.push({ pts: Array.from({ length: 16 }, (_, k) => { const t = k / 15; return mix(mix(a, m, t), mix(m, e, t), t); }), wide: 0.0006, col: C.out, seed: 0 });
  }
  show("twigs", twigs, { base: 0.5, speed: 0, fire: 0, near: 0.006 });


  /* ---------- wires big enough to see from across the room: the way down and the two ways up, for each leg ---------- */
  {
    const whole = { pts: [...motor.pts, ...toShin.pts], at: [...motor.at, ...toShin.at.map((s) => s + SECOND)] };
    const thin = (q) => { const pts = [], at = []; let last = -1; q.pts.forEach((p, i) => { if (i === q.pts.length - 1 || q.at[i] - last > 0.004) { pts.push(p); at.push(q.at[i]); last = q.at[i]; } }); return { pts, at }; };
    // Drawn apart, so that each can be followed: in life they are millimetres from each other.
    const lane = { wireDown: [0.017, 0], wireTouch: [0.006, -0.014], wirePain: [0.028, 0.014] };
    const spread = ([x, y, z], [inCord, inLeg]) => { const cord = ease((y - 0.97) / 0.07) * (1 - ease((y - 1.545) / 0.035)), low = 1 - ease((y - 0.97) / 0.07); return [x + (inCord * Math.tanh(x / 0.0009) - x) * cord + Math.sign(x) * inLeg * low, y, z]; };
    for (const [name, q, col] of [["wireDown", whole, C.down], ["wireTouch", touch, C.touch], ["wirePain", pain, C.pain]]) {
      const t = thin(q), at = t.at, pts = t.pts.map((p) => spread(p, lane[name])), o = { base: 0.85, speed: name === "wirePain" ? 0.35 : 0.7, gap: 0.42, long: 0.09, fire: 1, near: 0.01, least: 1.6 };
      show(name + "R", [{ pts, at, wide: 0.0075, col, seed: 0.1 }], o);
      show(name + "L", [{ pts: pts.map(other), at, wide: 0.0075, col, seed: 0.23 }], o);
    }
  }
  // A touch and a pain on their way up the leg, side by side until they reach the cord.
  for (const [name, q, k, col] of [["upTouch", touch, 1, C.touch], ["upPain", pain, -1, C.pain]]) { const pts = [], at = []; let last = -1; q.pts.forEach((p, i) => { const s = q.at[i]; if (s > q.mark.enters + 0.14 || s - last < 0.0025) return; pts.push([p[0] + k * apart(s), p[1], p[2]]); at.push(s); last = s; }); show(name, [{ pts, at, wide: (j, s) => apart(s) * 0.42, col, seed: 0.3 }], { base: 0.42, fire: 0, least: 1.2, near: 0.006 }); }
  // The two halves of the knee jerk.
  { const sparse = (q) => { const pts = [], at = []; let last = -1; q.pts.forEach((p, i) => { if (i === q.pts.length - 1 || q.at[i] - last > 0.0025) { pts.push(p); at.push(q.at[i]); last = q.at[i]; } }); return { pts, at }; }, fat = (k, s, q) => 0.0002 + 0.0016 * ease((q < 0 ? s : q - s) / 0.2);
    const a = sparse(stretch), b = sparse(kick);
    show("spindleUp", [{ ...a, wide: (k, s) => 0.0004 + 0.0028 * ease((stretch.mark.ganglion - s) / 0.15), col: C.touch, seed: 0.4 }], { base: 0.5, fire: 0, least: 1.8 });
    show("kickDown", [{ ...b, wide: (k, s) => 0.0004 + 0.0028 * ease((s - kick.mark.leaves) / 0.15), col: C.out, seed: 0.6 }], { base: 0.5, fire: 0, least: 1.8 });
    // Drawn over the bones, or the thigh would hide the way they go.
    line.spindleUp.material.depthTest = line.kickDown.material.depthTest = false; }
  const bench = benches({ scene, geo, part, show, parts });
  mine.visible = next.visible = false;

  const dots = new Dots(900), over = new Dots(40, true); scene.add(dots.mesh, over.mesh);
  const specks = dust(); scene.add(specks);
  return { scene, parts, line, mine, next, first, second, bodies, bud, ends, dots, over, specks, girth, c2, bench };
}
