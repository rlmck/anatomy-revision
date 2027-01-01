// Things made for the two rides: the swelling on the back root with its cells inside, and the ending of a nerve fibre on a muscle fibre.
import * as T from "three";
import { clamp, ease, now, put, V, w } from "./stage.js";
import { hex, tissue, tubes } from "./gfx.js";
import { along, GANGLION, pain, toShin, touch } from "./roads";
import { JOIN } from "./bench.js";
import { add, apart, mix, sub, unit } from "./world.js";

const one = (f) => { let v, done; return () => { if (!done) { done = 1; v = f(); } return v; }; };
const ones = (g) => { if (!g.getAttribute("aFold")) g.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(1), 1)); return g; };
/** Adds something to the parts, so that put() works on it. */
const part = (name, geo, col, rim, o = {}) => {
  ones(geo); const zero = { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, near = o.near ?? 0.0006;
  const p = { name, side: 0, now: { ...zero }, want: { ...zero }, dye: hex(o.dye ?? rim), base: { near, keep: 1.35 }, near, keep: 1.35, half: 0, cut: 9, spot: null, only: 0 };
  for (const glass of [false, true]) { const m = new T.Mesh(geo, tissue(col, rim, { clear: 0.02, ...o, near, glass })); m.frustumCulled = false; m.renderOrder = glass ? 2 : 0; m.visible = false; m.userData.part = name; w.scene.add(m); if (glass) p.glass = m; else { p.solid = m; m.userData.solid = true; } }
  return (w.parts[name] = p);
};
const joined = (list) => { let n = 0; const pos = [], nor = [], ix = [], fold = []; for (const g of list) { ones(g); for (const v of g.getAttribute("position").array) pos.push(v); for (const v of g.getAttribute("normal").array) nor.push(v); for (const v of g.getAttribute("aFold").array) fold.push(v); for (const i of g.index.array) ix.push(i + n); n += g.getAttribute("position").count; } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aFold", new T.Float32BufferAttribute(fold, 1)); g.setIndex(ix); return g; };
const bend = (a, m, b, n = 20) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return mix(mix(a, m, t), mix(m, b, t), t); });

/* ---------- the swelling on the back root ---------- */
const SG = touch.mark.ganglion, CAM = unit([-0.17, 0.18, -0.97]);
const DRG = [];
/** A real swelling in the nerve, with a window cut in the side nearest to you, so that the cells show. */
export const ganglion = one(() => {
  const from = touch.mark.enters - 0.03, to = SG + 0.03, N = 190, M = 72, pos = [], nor = [], ix = [], keep = [];
  const mid = (s) => { const a = along(touch, s), b = along(pain, s + pain.mark.ganglion - SG); return mix(a, b, 0.5); }, soft = (s) => { let q = [0, 0, 0]; for (let k = -6; k <= 6; k++) q = add(q, mid(s + k * 0.0007), 1 / 13); return q; };
  const R = (s) => 0.00155 + 0.0031 * Math.exp(-(Math.abs((s - SG) / 0.0066) ** 2.6));
  for (let i = 0; i <= N; i++) {
    const s = from + ((to - from) * i) / N, c = soft(s), d = unit(sub(soft(s + 0.0006), soft(s - 0.0006))), x = unit(sub(CAM, d.map((v) => v * (d[0] * CAM[0] + d[1] * CAM[1] + d[2] * CAM[2])))), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], r = R(s), lean = (R(s + 0.0003) - R(s - 0.0003)) / 0.0006;
    for (let k = 0; k <= M; k++) { const t = (k / M) * Math.PI * 2 - Math.PI, n = unit(add(add(x.map((v) => v * Math.cos(t)), y, Math.sin(t)), d, -lean)); pos.push(...add(add(c, x, Math.cos(t) * r), y, Math.sin(t) * r)); nor.push(...n); keep.push(((s - SG) / 0.0062) ** 2 + (t / 1.12) ** 2); }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + 1, c = a + M + 1, d = c + 1; if (Math.min(keep[a], keep[b], keep[c], keep[d]) > 1) ix.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setIndex(ix); part("drgShell", g, "#c8963f", "#ffe0a0", { inside: "#5a3a26" });
  // The bodies: each on a short stalk, off to the side of its fibre.
  const d = unit(sub(soft(SG + 0.002), soft(SG - 0.002))), up = unit(sub(CAM, d.map((v) => v * (d[0] * CAM[0] + d[1] * CAM[1] + d[2] * CAM[2])))), side = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
  const put3 = (a, b, c) => add(add(add(soft(SG + a), side, b), up, c), d, 0), ball = (p, r, j) => { const q = new T.SphereGeometry(r, 30, 22); q.scale(1 + 0.08 * Math.sin(j * 3), 1 - 0.06 * Math.sin(j * 5), 1); q.translate(...p); return q; }, stalk = (p, a, b0) => tubes([{ pts: bend(p, add(mix(p, put3(a, b0, 0), 0.5), d, 0.0005), put3(a, b0, 0)), r: () => 0.00016 }], 8);
  const spots = [[-0.0014, 0.0023, 0.0011, "B"], [0.0018, -0.0023, 0.001, "G"], [0.0017, 0.0023, 0.0006], [-0.0038, 0.0018, 0.0004], [-0.0018, -0.0024, 0.0005], [-0.0044, -0.0014, 0.0006], [0.0045, 0.0013, 0.0005], [0.0047, -0.0014, 0.0003]];
  const rest = []; spots.forEach(([a, b, c, n], j) => { const p = put3(a, b, c), q = joined([ball(p, n ? 0.00098 : 0.00078, j), stalk(p, a + 0.001, Math.sign(b) * 0.0004)]); if (n) { DRG.push(p); part("drg" + n, q, n === "B" ? "#3e78b8" : "#23825a", n === "B" ? "#a8d0ff" : "#8ff0c0", { dye: n === "B" ? "#3e9bff" : "#2fd08a", core: [...p, 0.0004], near: 0.0006 }); } else rest.push(q); });
  part("drgRest", joined(rest), "#b98a4c", "#ffdc9a"); return { DRG, soft };
});

/* ---------- the nerve's endings in the muscle that lifts the foot ---------- */
/** The middle of that muscle at a height, and roughly how wide it is there. */
const belly = (y) => { const p = w.parts.tibialis.solid.geometry.getAttribute("position").array; let n = 0; const c = [0, y, 0]; for (let i = 0; i < p.length; i += 3) if (p[i] < 0 && Math.abs(p[i + 1] - y) < 0.006) { c[0] += p[i]; c[2] += p[i + 2]; n++; } return [c[0] / n, y, c[2] / n]; };
const AZ = 318, RIGHT = [Math.cos((AZ * Math.PI) / 180), 0, -Math.sin((AZ * Math.PI) / 180)], NEAR = [Math.sin((AZ * Math.PI) / 180), 0, Math.cos((AZ * Math.PI) / 180)];
const K = 0.16; // how big the ending is beside the one in the chapter about cells
/** One ending, and the muscle fibre it meets. Everything is set out from E, the place they meet. */
export const endings = one(() => {
  const E = add(belly(0.262), NEAR, 0.001), start = along(toShin, toShin.length - 0.022), fork = mix(along(toShin, toShin.length - 0.006), belly(0.27), 0.45);
  const at = (x, y, z) => add(add(add(E, RIGHT, x), [0, 1, 0], y), NEAR, z);
  // The model's points for an ending have it pointing down: here it points across, at the fibre.
  const turn = ([x, y, z]) => { const q = [x - JOIN[0], y - JOIN[1], z - JOIN[2]].map((v) => v * K); return at(-q[1], q[0], q[2]); };
  const moved = (name) => { const g = w.parts[name].solid.geometry.clone(), p = g.getAttribute("position"), n = g.getAttribute("normal"); for (let i = 0; i < p.count; i++) { p.setXYZ(i, ...turn([p.getX(i), p.getY(i), p.getZ(i)])); const [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)]; n.setXYZ(i, ...add(add(RIGHT.map((v) => -v * b), [0, 1, 0], a), NEAR, c)); } return g; };
  part("plateEnd", moved("sender"), "#d98a52", "#ffd0a0", { clear: 0.06, dye: "#ff7d1c" }); part("plateLocks", moved("locks"), "#5cc4b6", "#b4fff2");
  const wire = bend(at(-0.0024, 0, 0), at(-0.0052, 0, -0.0002), at(-0.0062, 0.0085, -0.0012), 40);
  part("plateAxon", joined([tubes([{ pts: wire, r: (k) => 0.00018 }], 14), ...[0.1, 0.4, 0.7].map((a) => { const pts = Array.from({ length: 24 }, (_, i) => { const k = (a + 0.27 * (i / 23)) * 39, j = Math.min(38, Math.floor(k)); return mix(wire[j], wire[j + 1], k - j); }); return tubes([{ pts, r: (k) => 0.00046 * Math.sqrt(Math.max(0.02, 1 - Math.abs(2 * k - 1) ** 8)) }], 18); })]), "#f0d8b4", "#fff0d8", { dye: "#ff7d1c" });
  // Muscle fibres, side by side, banded across. The one in front has a folded hollow where the ending sits.
  const fibre = (cx, cz, r, hollow) => {
    const A = hollow ? 110 : 40, B = hollow ? 420 : 300, L = 0.034, pos = [], fold = [], ix = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++) {
      const y = (j / B - 0.5) * L, a = (i / A) * Math.PI * 2, x = -Math.cos(a), z = Math.sin(a); let q = r, f = 0.72 + 0.28 * Math.cos((y / 0.00042) * Math.PI * 2);
      if (hollow) { const rho = Math.hypot(y, z * r), on = x < 0 ? Math.exp(-((rho / 0.00125) ** 6)) : 0; q += 0.00016 * on - 0.00006 * on * (0.5 + 0.5 * Math.cos((y / 0.00026) * Math.PI * 2)); const flat = r * (1 - Math.sqrt(Math.max(0, 1 - z * z))) * on; pos.push(...at(cx + x * q - flat, y, cz + z * q)); f = f * (1 - on) + on * (0.55 + 0.4 * Math.cos((y / 0.00026) * Math.PI * 2)); }
      else pos.push(...at(cx + x * q, y, cz + z * q)); fold.push(clamp(f));
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + ((i + 1) % A); ix.push(a, b, a + A, b, b + A, a + A); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("aFold", new T.Float32BufferAttribute(fold, 1)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const R0 = 0.0019; part("plateFibre", fibre(R0 + 0.00024, 0, R0, 1), "#b8443a", "#ff9a80", { dye: "#ff7d1c" });
  part("plateOthers", joined([[R0 * 3.15, -0.0008], [R0 * 2.1, -0.0036], [R0 * 4.4, -0.004], [-0.0002, -0.0054], [R0 * 5.3, -0.0006], [-0.0042, -0.0062]].map(([x, z]) => fibre(x, z, R0 * 0.94))), "#7a2c28", "#c8604e");
  // The fibre splitting up inside the muscle, one branch to each of these, and one to the ending above.
  const tips = [[0.036, 0.3, 0.2], [0.02, -0.5, 0.5], [0.006, 0.75, 0], [-0.006, -0.7, -0.2], [-0.022, 0.55, 0.4], [-0.036, -0.35, 0.3], [-0.05, 0.25, -0.1], [0.012, 0.2, -0.7]].map(([dy, x, z]) => { const b = belly(0.262 + dy); return add(add(b, RIGHT, x * 0.009), NEAR, z * 0.006); });
  const twig = (b) => bend(fork, [fork[0] * 0.55 + b[0] * 0.45, fork[1] * 0.35 + b[1] * 0.65, fork[2] * 0.4 + b[2] * 0.6], b, 26), all = [wire.at(-1), ...tips], paths = all.map(twig);
  part("tree", joined([tubes([{ pts: bend(start, along(toShin, toShin.length - 0.01), fork, 24), r: () => 0.00085 }], 12), ...paths.map((pts, i) => tubes([{ pts, r: (k) => 0.00075 - (i ? 0.00033 : 0.00042) * k }], 10)), ...tips.map((p) => { const g = new T.SphereGeometry(0.0011, 20, 14); g.translate(...p); return g; })]), "#e0983c", "#ffe0a0", { dye: "#ff9a3c", near: 0.003 });
  // It's inside the muscle, and has to be seen through it, so it's drawn as if it were much nearer.
  Object.assign(w.parts.tree.solid.material, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6e6 }); w.parts.tree.solid.renderOrder = 1;
  return { E, at, turn, paths, tips, wire, start, fork };
});
/** The ending at work. k: 0 the order arrives, 2 the sacs empty, 3 it lands, 4 cleared away. */
export function plate(k, show = 1, DYE) {
  const { turn, wire, at } = endings(), D = w.dots, B = w.bench, c = now.clock, [X, Y, Z] = JOIN, up = (x, y, z) => turn([X + x, Y + y, Z + z]);
  const land = ease((k - 2.9) / 0.4), hot = Math.exp(-(((k - 0.95) / 0.5) ** 2));
  put("plateEnd", { g: show, glow: 0.6 * hot }); put("plateAxon", { s: show, glow: 0.5 * hot }); put("plateLocks", { s: show, glow: land * 0.9, dye: "#ffd27a" }); put("plateFibre", { s: show, glow: 0.42 * land * (0.85 + 0.15 * Math.sin(c * 9)), dye: "#ff7d1c" }); put("plateOthers", { s: show });
  if (show < 0.5) return;
  if (k > -0.6 && k < 1) { const u = clamp((k + 0.6) / 1.5), q = (1 - ease(u)) * 39, on = (v) => { const j = clamp(v, 0, 38.99), i = Math.floor(j); return mix(wire[i], wire[i + 1], j - i); }; for (let i = 0; i < 9; i++) { const p = on(q + i * 1.3); w.over.add(...p, 0.0005 * (1 - i / 11), DYE.out, 0.8 * (1 - i / 10)); } }
  B.sacs.forEach((s, i) => { const go = i % 2 === 0, d = go ? ease((k - 1.2 - (i % 5) * 0.06) / 0.5) : 0, open = go ? ease((k - 1.75 - (i % 5) * 0.06) / 0.3) : 0, wob = Math.sin(c * 1.4 + i) * 0.00012, y0 = s[1] - Y; D.add(...up(s[0] - X + wob, y0 + (0.0015 - y0) * d + wob, s[2] - Z + wob), 0.0012 * K * (1 - 0.5 * open), DYE.gold, 0.85 * (1 - open)); });
  if (k > 1.8) for (let i = 0; i < 170; i++) { const s = B.sites[i % B.sites.length], h = (i * 0.618) % 1, a = i * 2.4, q = clamp((k - 1.85 - h * 0.55) / 0.85), away = ease((k - 3.6 - h * 0.3) / 0.7); if (q <= 0 || away >= 1) continue; const e = ease(q), r = 0.0005 + 0.005 * away; D.add(...up(s[0] - X + Math.cos(a) * r, 0.0009 - 0.0014 * e, s[2] - Z + Math.sin(a) * r), 0.0006 * K, DYE.gold, 1.1 * (1 - away)); }
  // The order runs off both ways along the muscle fibre.
  if (k > 3.1) { const u = (k - 3.1) * 0.011; for (const m of [1, -1]) for (let i = 0; i < 12; i++) { const y = u - i * 0.00045; if (y > 0) w.over.add(...at(0.0019, m * y, 0.0019), 0.0016 * (1 - i / 14), DYE.out, 0.45 * (1 - i / 12) * Math.exp(-(k - 3.1) * 0.9)); } }
}
export { GANGLION };
