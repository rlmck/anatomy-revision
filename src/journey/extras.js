// Things made for chapters 6 to 8: solid wires that can be cut, the ways out from each level of the cord, a hammer, a needle and a muscle spindle, and a big toe that lifts.
import * as T from "three";
import { C, clamp, ease, now, put, w, world } from "./stage.js";
import { COMMON, Dots, FOOT, hex, PAINT, tissue, tubes, uFoot, uHip, uKnee, V } from "./gfx.js";
import { along, inCord, kick, L5, motor, pain, toShin, touch } from "./roads";
import { SECOND } from "./world.js";
import { CUT } from "./bench.js";

const one = (f) => { let v, done; return () => { if (!done) { done = 1; v = f(); } return v; }; };
export const lerp = (a, b, k) => a + (b - a) * k;
export const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** 0 before a, 1 after b, and smooth between. */
export const ramp = (x, a, b) => ease((x - a) / (b - a));
/** Between two views. */
export const between = (a, b, k) => {
  if (k <= 0) return a; if (k >= 1) return b; const lg = (p, q) => Math.exp(lerp(Math.log(p), Math.log(q), k));
  return { at: a.at.clone().lerp(b.at, k), d: lg(a.d, b.d), q: a.q.clone().slerp(b.q, k), fov: lerp(a.fov, b.fov, k), fog: lg(a.fog, b.fog), close: lg(a.close, b.close), near: lg(a.near, b.near) };
};
/** Done just before each frame is drawn. */
const first = []; const before = (f) => { first.push(f); w.scene.onBeforeRender = () => first.forEach((g) => g()); };
/** Soft clouds of colour with no bright middle. */
const mist = one(() => { const d = new Dots(160), m = d.mesh.material; m.fragmentShader = m.fragmentShader.replace("float heart = exp(-r * r * 60.0), soft = pow(1.0 - r, 3.0) * 0.6 + heart * 2.6;", "float heart = 0.0, soft = pow(1.0 - r * r, 3.0) * 0.5;"); d.mesh.renderOrder = 4; w.scene.add(d.mesh); d.for = -1; before(() => { if (d.for !== now.clock) d.begin(); d.end(); }); return d; });
/** A cloud at a place: how big, what colour, how strong. */
export const haze = (p, r, dye, k = 1) => { const d = mist(); if (d.for !== now.clock) { d.begin(); d.for = now.clock; } d.add(...p, r, dye, k); };
/** A soft glow along a line through a limb, like the shading on a body chart. */
export const aura = (pts, r, dye, k = 1) => { if (k < 0.01) return; pts.forEach((p, i) => haze(p, r * (0.94 + 0.06 * Math.sin(now.clock * 2.2 - i * 0.7)), dye, k)); };
/** Points evenly along a line through these. */
export const spread = (list, n) => { const c = new T.CatmullRomCurve3(list.map(V), false, "centripetal"); return c.getSpacedPoints(n - 1).map((p) => p.toArray()); };

/* ---------- in step with the words ---------- */
const weigh = (t) => { let n = 0; for (const c of t) n += c === "." || c === "?" ? 9 : c === "," || c === ":" ? 5 : 1; return n; };
/** Seconds since the eye reached a word of what's said after an answer. Below 0 if that's still to come. */
export const heard = (st, word) => { if (st.then) st.why = st.then; if (!st.why || !st.T) return -9; const t = (st.b.plainWhy ??= st.b.ask.why.replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1").replaceAll("’", "'")), i = word ? t.indexOf(word) : 0; if (i < 0) throw new Error("No such word: " + word); return st.age - st.why.at - (weigh(t.slice(0, i)) / Math.max(1, weigh(t) - 9)) * (st.T - 2.9); };

const plain = (b) => (b.plain ??= (b.say ?? "").replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1").replaceAll("’", "'"));
/** The same for a line that's being said. */
export const reached = (st, word) => { if (!st.begun || !st.T) return -9; const t = plain(st.b), i = t.indexOf(word); if (i < 0) throw new Error("No such word: " + word); return st.age - (weigh(t.slice(0, i)) / Math.max(1, weigh(t) - 9)) * (st.T - 0.45 - (st.b.hold ?? 0)); };

/* ---------- an arm in outline ---------- */
const SHOULDER = [-0.158, 1.384, -0.024], ELBOW = [-0.243, 1.092, -0.03];
const limb = one(() => {
  const pipe = (list, f) => tubes([{ pts: spread(list, 60), r: f }], 28), at = (t) => (k) => { let i = 0; while (i < t.length - 2 && k > t[i + 1][0]) i++; return lerp(t[i][1], t[i + 1][1], ramp(k, t[i][0], t[i + 1][0])); };
  part("armUp", pipe([[-0.158, 1.452, -0.03], [-0.176, 1.4, -0.032], [-0.212, 1.24, -0.036], ELBOW], at([[0, 0.004], [0.06, 0.034], [0.2, 0.054], [0.6, 0.046], [1, 0.036]])), "#5a6a90", "#b8c8ff", { clear: 0.02 });
  part("armLow", pipe([ELBOW, [-0.262, 0.95, 0], [-0.281, 0.82, 0.03], [-0.291, 0.74, 0.045], [-0.295, 0.675, 0.053]], at([[0, 0.036], [0.15, 0.042], [0.55, 0.026], [0.68, 0.03], [0.9, 0.026], [0.97, 0.017], [1, 0.003]])), "#5a6a90", "#b8c8ff", { clear: 0.02 }); return 1;
});
const about = (p, axis, a) => new T.Matrix4().makeTranslation(...p).multiply(new T.Matrix4().makeRotationAxis(axis, a)).multiply(new T.Matrix4().makeTranslation(...p.map((v) => -v)));
const XX = new T.Vector3(1, 0, 0), ZZ = new T.Vector3(0, 0, 1);
/** The bones inside it: which of the skeleton's points belong to the upper arm, and which to the forearm and hand. And the deltoid, which goes with the bone more and more towards its lower end. */
const inside = one(() => {
  const g = w.parts.skeleton.solid.geometry, P = g.getAttribute("position").array, n = P.length / 3, up = Array.from({ length: n }, (_, i) => i), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), box = {}, ix = g.index.array;
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((c) => Math.round(P[i * 3 + c] * 2e4)).join(); if (at.has(k)) up[f(i)] = f(at.get(k)); else at.set(k, i); }
  for (let i = 0; i < ix.length; i += 3) { up[f(ix[i])] = f(ix[i + 1]); up[f(ix[i + 2])] = f(ix[i + 1]); }
  for (let i = 0; i < n; i++) { const b = (box[f(i)] ??= [9, -9, -9, []]); b[0] = Math.min(b[0], P[i * 3]); b[1] = Math.max(b[1], P[i * 3]); b[2] = Math.max(b[2], P[i * 3 + 1]); b[3].push(i); }
  const all = Object.values(box), low = all.filter((b) => b[1] < -0.2 && b[2] < 1.12).flatMap((b) => b[3]), high = all.filter((b) => b[0] < -0.24 && b[2] > 1.38 && b[2] < 1.42).flatMap((b) => b[3]), D = w.parts.deltoid.solid.geometry, Q = D.getAttribute("position").array;
  const keep = (g) => ({ g, pos: g.getAttribute("position").array.slice(), nor: g.getAttribute("normal").array.slice() }), m = Array.from({ length: Q.length / 3 }, (_, i) => i);
  return { bones: { ...keep(g), high, low }, flesh: { ...keep(D), m, k: m.map((i) => lerp(0.42, 0.9, ramp(Q[i * 3 + 1], 1.42, 1.25))) } };
});
const sway = { out: 0, bend: 0, at: -1, was: 0 }, turnPts = (o, list, angle, axis, centre) => { const P = o.g.getAttribute("position"), N = o.g.getAttribute("normal"), v = new T.Vector3(), c = V(centre); list.forEach((i, j) => { const a = typeof angle === "function" ? angle(j) : angle; v.fromArray(o.src ?? o.pos, i * 3).sub(c).applyAxisAngle(axis, a).add(c).toArray(P.array, i * 3); v.fromArray(o.srcN ?? o.nor, i * 3).applyAxisAngle(axis, a).toArray(N.array, i * 3); }); P.needsUpdate = N.needsUpdate = true; };
/** Moves them. It follows what's asked for a moment behind, so that nothing jumps from one line to the next. */
const swayTo = (out, bend) => {
  const k = 1 - Math.exp(-Math.max(0, Math.min(0.2, now.clock - sway.was)) / 0.12); sway.was = now.clock; const o = Math.abs(out - sway.out) < 2e-3 ? out : lerp(sway.out, out, k), b = Math.abs(bend - sway.bend) < 2e-3 ? bend : lerp(sway.bend, bend, k); if (o === sway.out && b === sway.bend) return; sway.out = o; sway.bend = b;
  const { bones, flesh } = inside(), P = bones.g.getAttribute("position").array, N = bones.g.getAttribute("normal").array; turnPts(bones, bones.high, -o, ZZ, SHOULDER); turnPts(bones, bones.low, -b, XX, ELBOW); turnPts({ ...bones, src: P, srcN: N }, bones.low, -o, ZZ, SHOULDER); turnPts(flesh, flesh.m, (j) => -o * flesh.k[j], ZZ, SHOULDER);
};
const hang = one(() => { before(() => { if (sway.at !== now.clock && (sway.out || sway.bend)) swayTo(0, 0); }); return 1; });
/** The right arm, in outline with its bones in it. out: how far it's lifted to the side, in radians. bend: how far the elbow's bent. It leaves a soft trail where the hand has been. */
export function arm({ out: wantOut = 0, bend: wantBend = 0, k = 1, from = null } = {}) {
  limb(); hang(); sway.at = now.clock; swayTo(wantOut, wantBend); const { out, bend } = sway; const o = about(SHOULDER, ZZ, -out), b = (x) => o.clone().multiply(about(ELBOW, XX, -x)); place("armUp", o); place("armLow", b(bend)); put("armUp armLow", { g: k });
  const tip = (x, y) => V([-0.281, 0.82, 0.03]).applyMatrix4(about(SHOULDER, ZZ, -x).multiply(about(ELBOW, XX, -y))).toArray();
  if (from) { const [o0, b0] = from; for (let i = 0; i <= 46; i++) { const u = i / 46, p = tip(lerp(o0, out, u), lerp(b0, bend, u)); w.dots.add(...p, 0.007, hexOf("#ffb27a"), 0.75 * k * (0.25 + 0.75 * u) * Math.min(1, (Math.abs(out - o0) + Math.abs(bend - b0)) * 3)); } }
}

/* ---------- solid wires ---------- */
/** From across the room the roads have to be drawn far apart to be told from each other. Close to, they come in to where they belong, inside the spine. 0 to 1. */
const snug = { value: 0 }, APART = new WeakSet(), apart = (q) => { for (const p of q.pts) APART.add(p); return q; }, SNUG = 0.34, region = (y) => { const k = (v) => v * v * (3 - 2 * v), c = (v) => Math.min(1, Math.max(0, v)); return k(c((y - 0.97) / 0.12)) * (1 - k(c((y - 1.53) / 0.07))); }, tucked = (p) => [p[0] * lerp(1, SNUG, snug.value * region(p[1])), p[1], p[2]];
const CABLE_V = /* glsl */ `
  ${COMMON}
  ${FOOT}
  in float aS; in float aR; uniform float uThin; uniform float uFat; uniform float uGone; uniform float uBreak; uniform float uSnug; uniform float uLanes;
  out vec3 vN; out vec3 vW; out vec3 vE; out float vS;
  void main() {
    float turn = position.x < 0.0 ? smoothstep(0.1, 0.07, position.y) : 0.0;
    vec3 mid = bent(position - normal * aR, turn, position), p = bent(position, turn, position);
    vec3 n = normalize(p - mid + 1e-7);
    float snug = uSnug * uLanes * smoothstep(0.97, 1.09, position.y) * (1.0 - smoothstep(1.53, 1.6, position.y)); mid.x *= mix(1.0, 0.34, snug);
    // Never thinner than a few pixels. It narrows to a point on each side of a cut.
    float px = 2.0 * length(cameraPosition - mid) / (projectionMatrix[1][1] * uView.y), r = max(aR + uFat * max(0.0, length(cameraPosition - mid) - 0.7), px * uThin); // A little thicker from far away, if asked for.
    r *= mix(1.0, 0.42, snug) * (0.25 + 0.75 * smoothstep(0.6, 1.9, abs(aS - uGone) / uBreak));
    p = mid + n * r;
    vN = n; vW = p; vS = aS; vec4 v = viewMatrix * vec4(p, 1.0); vE = v.xyz; gl_Position = projectionMatrix * v;
  }`;
const CABLE_F = /* glsl */ `
  ${PAINT}
  uniform vec3 uDye; uniform float uShow; uniform float uBase; uniform float uGone; uniform float uBreak; uniform float uHot; uniform float uSpeed; uniform float uGap; uniform float uLong; uniform float uFire; uniform float uSeed; uniform float uHead; uniform float uNear;
  in vec3 vN; in vec3 vW; in vec3 vE; in float vS;
  out vec4 color;
  void main() {
    float off = vS - uGone;
    if (abs(off) < uBreak || length(vE) < uNear) discard;
    vec3 n = normalize(vN), e = normalize(cameraPosition - vW); n *= dot(n, e) < 0.0 ? -1.0 : 1.0;
    float facing = clamp(dot(n, e), 0.0, 1.0), turned = 1.0 - facing;
    // Dark spreads along what's been cut off, from the cut to the far end.
    float dead = step(0.0, off) * (1.0 - smoothstep(uHead - 0.03, uHead, off));
    vec3 base = mix(uDye, vec3(0.2, 0.21, 0.28), dead);
    vec3 wrap = vec3(0.6), lit = clamp((dot(n, uKey) + wrap) / (1.0 + wrap), 0.0, 1.0);
    vec3 c = base * (lit * lit * 0.62 + 0.16) * uBase + vec3(1.0) * pow(max(dot(n, normalize(uKey + e)), 0.0), 60.0) * 0.16 * uBase;
    c += base * pow(turned, 2.5) * 0.35 * uBase;
    float run = (uTime * uSpeed - vS) / uGap + uSeed * 31.0, front = fract(run) * uGap / uLong, there = step(hash(vec3(floor(run), uSeed * 97.0, 5.0)), uFire);
    float pulse = there * exp(-front * 2.6) * smoothstep(0.0, 0.1, front) * (1.0 - step(0.0, off));
    c += uDye * pulse * (0.5 + 0.6 * facing) + mix(uDye, vec3(1.0, 0.96, 0.9), 0.5) * pulse * pulse * facing * 0.75;
    // The cut ends are still hot.
    float q = (abs(off) - uBreak) / (uBreak * 1.7);
    c += (vec3(1.0, 0.62, 0.25) * exp(-q * 1.5) * 0.9 + vec3(1.0, 0.9, 0.7) * exp(-q * 6.0) * 1.3) * uHot * (off < 0.0 ? 1.0 : 0.45);
    c = mix(backdrop(), c, exp(-length(vE) * uFog));
    float cover = uShow > 0.995 ? 1.0 : clamp(uShow + (weave() - 0.5) * min(0.25, 2.0 * uShow), 0.0, 1.0);
    if (cover < 0.06) discard;
    color = vec4(c, cover);
  }`;
/** They come and go by themselves: any that isn't asked for in a frame fades away. */
const all = {}; let clockWas = 0;
const tend = one(() => { before(() => { const k = 1 - Math.exp(-Math.max(0, now.clock - clockWas) / 0.3); clockWas = now.clock; snug.value = now.shot ? 1 - ramp(now.shot.d * now.zoom, 0.75, 1.3) : 0; for (const m of Object.values(all)) { const u = m.material.uniforms.uShow, t = m.userData.at === now.clock ? m.userData.want : 0; u.value += (t - u.value) * k; if (Math.abs(u.value - t) < 0.004) u.value = t; m.visible = u.value > 0.01; } }); return 1; });
/** Shows a wire. gone: how far along it's cut. wide: half the gap there. hot: how much the ends glow. head: how far the dark has spread. */
export const wireOn = (name, k = 1, o = {}) => { const m = all[name], u = m.material.uniforms; m.userData.want = k; m.userData.at = now.clock; u.uBase.value = o.base ?? 1; u.uGone.value = o.gone ?? 99; u.uBreak.value = o.wide ?? 0.008; u.uHot.value = o.hot ?? 0; u.uHead.value = o.head ?? 9; u.uFire.value = o.fire ?? m.userData.fire; };
/** Makes a solid wire along a line. */
export function cable(name, { pts, at }, r, col, o = {}) {
  if (all[name]) return all[name]; tend();
  const lanes = pts.some((p) => APART.has(p)) ? 1 : 0;
  const u = { uDye: hex(col), uShow: 0, uBase: o.base ?? 1, uGone: 99, uBreak: 0.008, uHot: 0, uHead: 9, uSpeed: o.speed ?? 0.55, uGap: o.gap ?? 0.42, uLong: o.long ?? 0.07, uFire: o.fire ?? 1, uSeed: o.seed ?? 0.1, uThin: o.thin ?? 1.5, uFat: o.fat ?? 0, uNear: 0.01 };
  const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...world, uFoot, uKnee, uHip, uSnug: snug, uLanes: { value: lanes }, ...Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) }, vertexShader: CABLE_V, fragmentShader: CABLE_F, side: T.DoubleSide, alphaToCoverage: true });
  const m = new T.Mesh(tubes([{ pts, at, r: typeof r === "function" ? r : () => r }], 10), mat); m.frustumCulled = false; m.visible = false; m.userData = { want: 0, at: -1, fire: o.fire ?? 1 }; w.scene.add(m); return (all[name] = m);
}
const wob = (x, k) => Math.tanh(x / k);
/** The three ways for each leg, drawn apart so that each can be followed: in life they're millimetres from each other. */
export const LANE = { down: [0.021, 0.0075, 0, C.down], touch: [0.0085, 0, 0.026, C.touch], pain: [0.0335, 0.015, 0.013, C.pain] };
const laned = (q, [cord, head, leg], cross) => {
  const pts = [], at = []; let last = -1;
  q.pts.forEach((p, i) => {
    if (i < q.pts.length - 1 && q.at[i] - last < 0.005) return; last = q.at[i];
    const [x, y, z] = p, s = wob(x, cross), low = 1 - ramp(y, 0.965, 1.075), top = ramp(y, 1.57, 1.65);
    const inLeg = x + leg * ramp(y, 0.02, 0.1) * Math.min(1, -x / 0.045), inCordX = s * cord, inHead = x + s * head;
    pts.push([lerp(lerp(inCordX, inHead, top), inLeg, low), y, lerp(z, z - 0.006, low)]); at.push(q.at[i]);
  });
  // Rounded off, so that nothing has a corner in it.
  const soft = pts.map((p, i) => { if (i < 3 || i > pts.length - 4) return p; const o = [0, 0, 0]; let n = 0; for (let k = -3; k <= 3; k++) { const g = 4 - Math.abs(k); n += g; for (let c = 0; c < 3; c++) o[c] += pts[i + k][c] * g; } return o.map((v) => v / n); });
  return { pts: soft, at };
};
export const WHOLE = { pts: [...motor.pts, ...toShin.pts], at: [...motor.at, ...toShin.at.map((s) => s + SECOND)] };
export const road6 = one(() => ({ down: apart(laned(WHOLE, LANE.down, 0.0016)), touch: apart(laned(touch, LANE.touch, 0.0013)), pain: apart(laned(pain, LANE.pain, 0.0022)) }));
/** In the leg, some touch and pain from the top of the foot comes up beside the red, round the neck of the fibula, and joins the rest at the knee. In: which wire it joins, and how far to the side of the red it runs. */
const beside = (k, off) => { const { down, touch: t, pain: q } = road6(), main = k === "touch" ? t : q, red = down.pts.filter((p) => p[1] < 0.53), low = red.at(-1), foot = spread([low, [-0.098, 0.17, -0.008], [-0.089, 0.1, 0.006], [-0.088, 0.07, 0.026], [-0.092, 0.05, 0.06], [-0.094, 0.036, 0.09]], 40).slice(1);
  const pts = [...red, ...foot].reverse().map(([x, y, z]) => { const j = main.pts.reduce((b, p, i) => (Math.abs(p[1] - y) < Math.abs(main.pts[b][1] - y) ? i : b), 0), m = main.pts[j], e = ramp(y, 0.455, 0.525); return mix3([x + off, y, z - 0.003], m, e); }), at = [0]; pts.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(...p.map((v, c) => v - pts[i - 1][c]))); }); return { pts, at, length: at.at(-1) }; };
export const branches = one(() => { const B = { btouch: beside("touch", 0.0095), bpain: beside("pain", 0.019) }; for (const [k, c, n] of [["btouch", C.touch, 0.2], ["bpain", C.pain, 0.6]]) { const o = { speed: k === "bpain" ? 0.3 : 0.55, seed: n, gap: 0.3 }; cable("six" + k + "R", B[k], 0.0032, c, o); cable("six" + k + "L", flip(B[k]), 0.0032, c, { ...o, seed: n + 0.13 }); } return B; });
const wayOf = (k) => road6()[k] ?? branches()[k];
const flip = (q) => { const f = { at: q.at, pts: q.pts.map(([x, y, z]) => [-x, y, z]) }; return APART.has(q.pts[0]) ? apart(f) : f; };
export const wires6 = one(() => { const R = road6(); for (const k of ["down", "touch", "pain"]) { const o = { speed: k === "pain" ? 0.3 : 0.55, seed: k.length / 9 }; cable("six" + k + "R", R[k], 0.0046, LANE[k][3], o); cable("six" + k + "L", flip(R[k]), 0.0046, LANE[k][3], { ...o, seed: o.seed + 0.17 }); } });
/** Where a wire is, so far along it. side: 1 for the right leg's. */
export const onWire = (k, s, right = 1) => { const p = tucked(along(wayOf(k), s)); return right ? p : [-p[0], p[1], p[2]]; };

const legs = ["downR", "downL", "touchR", "touchL", "painR", "painL", "btouchR", "btouchL", "bpainR", "bpainL"];
/** How far along a wire is when it's at a height: the first time, or the last. */
export const atHeight = (k, y, last) => { const q = wayOf(k); let i = -1; q.pts.forEach((p, j) => { if (Math.abs(p[1] - y) < 0.006 && (i < 0 || last)) i = j; }); return q.at[i]; };
/** All six wires, or only some. cut: where each is cut, by name. lost: 1 to darken all of each way up that's cut, as nothing in it gets anywhere. age: seconds since. back: 1 as it's put right again. */
export const sixWires = (o = {}) => { wires6(); branches(); const { cut = {}, age = 0, back = 0, show = {} } = o; for (const n of legs) { const g = cut[n] !== undefined && age > 0, gone = n[0] !== "d" && age > 0 && (g || cut[n.replace(/^b/, "")] !== undefined); wireOn("six" + n, show[n] ?? 1, { gone: g ? cut[n] : 99, wide: g ? Math.max(0.0005, (0.004 + 0.009 * ramp(age, 0, 0.35)) * (1 - back)) : 0.001, hot: g ? (0.35 + 1.3 * Math.exp(-age * 0.5)) * (1 - back) : 0, head: g ? age * 0.75 * (1 - back) : 0, base: lerp(o.base ?? 1, 0.3, gone ? (o.lost ?? 0) : 0), fire: gone && o.lost > 0.5 ? 0 : o.fire }); } };
/** What a cut throws off: a flash, and a few sparks that drift down and go out. */
export const burst = (p, age, size = 1) => { if (age < 0 || age > 2.6) return; w.over.add(...p, (0.05 + 0.05 * age) * size, hexOf("#ffd9a0"), 1.1 * Math.exp(-age * 3.2)); for (let i = 0; i < 26; i++) { const a = i * 2.4, v = (0.05 + 0.07 * ((i * 0.618) % 1)) * size, q = 1 - Math.exp(-age * 2.2), life = 1 - age / (1.2 + 1.3 * ((i * 0.377) % 1)); if (life > 0) w.dots.add(p[0] + Math.cos(a) * v * q, p[1] + Math.sin(a * 1.7) * v * q * 0.8 - 0.03 * age * age * size, p[2] - 0.01 + Math.sin(a) * v * q, 0.0042 * size, hexOf(i % 3 ? "#ffb060" : "#fff0d0"), 1.1 * life); } };

/* ---------- the ways out from each level ---------- */
// Traced along the model's own nerves, from the gap between the vertebrae to the muscle. The model has no phrenic nerve, so that one is placed by hand.
const OUT = {
  C5: [[-0.0137, 1.4895, -0.0158], [-0.0235, 1.4841, -0.0132], [-0.0403, 1.469, -0.0123], [-0.0519, 1.4562, -0.0132], [-0.0686, 1.4385, -0.0194], [-0.0799, 1.4278, -0.0263], [-0.0953, 1.4094, -0.0259], [-0.1037, 1.4029, -0.0235], [-0.1184, 1.3911, -0.019], [-0.1341, 1.3722, -0.0203], [-0.1513, 1.3555, -0.0297], [-0.1707, 1.3494, -0.0387], [-0.1814, 1.3501, -0.0394], [-0.1908, 1.3548, -0.036]],
  C7: [[-0.0162, 1.4576, -0.0225], [-0.0264, 1.4524, -0.0207], [-0.0384, 1.4474, -0.0213], [-0.0589, 1.4377, -0.0254], [-0.0716, 1.4284, -0.0253], [-0.0841, 1.4193, -0.0233], [-0.1008, 1.3996, -0.0264], [-0.1156, 1.3853, -0.0257], [-0.1341, 1.3648, -0.0236], [-0.1491, 1.3462, -0.0274], [-0.1637, 1.3276, -0.0332], [-0.1786, 1.3048, -0.0392], [-0.187, 1.2871, -0.042], [-0.1975, 1.2605, -0.0446], [-0.2031, 1.2459, -0.047], [-0.205, 1.222, -0.056]],
  C3: [[-0.0136, 1.5045, -0.0155], [-0.0245, 1.4985, -0.0095], [-0.034, 1.489, -0.0045], [-0.0385, 1.468, 0.001], [-0.036, 1.44, 0.006], [-0.032, 1.405, 0.012], [-0.034, 1.37, 0.02], [-0.042, 1.33, 0.027], [-0.05, 1.29, 0.029], [-0.055, 1.255, 0.026]],
  S1: [[-0.0016, 0.9557, -0.0469], [-0.008, 0.9492, -0.0518], [-0.0158, 0.945, -0.054], [-0.0202, 0.9378, -0.0453], [-0.0216, 0.9317, -0.0377], [-0.0345, 0.9191, -0.0319], [-0.0474, 0.903, -0.0307], [-0.0522, 0.8804, -0.0444], [-0.0516, 0.8639, -0.0561], [-0.0553, 0.8395, -0.0607], [-0.0597, 0.8206, -0.0591], [-0.0637, 0.7953, -0.0562], [-0.0664, 0.7705, -0.053], [-0.0679, 0.7223, -0.0495], [-0.069, 0.6871, -0.0454], [-0.0735, 0.6317, -0.041], [-0.0777, 0.5707, -0.038], [-0.0765, 0.5401, -0.0398], [-0.0832, 0.5123, -0.0421], [-0.0835, 0.487, -0.0515], [-0.0804, 0.4618, -0.0627], [-0.081, 0.43, -0.071], [-0.081, 0.395, -0.08]],
  toe: [[-0.1213, 0.3813, -0.0436], [-0.1154, 0.3733, -0.0398], [-0.1065, 0.3553, -0.036], [-0.1024, 0.3332, -0.0308], [-0.1018, 0.3061, -0.029], [-0.1005, 0.28, -0.0265], [-0.099, 0.255, -0.022]],
};
const from = (y, d = 0.006) => [inCord(y, -0.45, -0.3), inCord(y - 0.001, -0.6, -0.8), inCord(y - d * 0.6, -0.95, -1.05)];
const road = (list) => { const pts = spread(list, Math.round(list.length * 7)), at = [0]; pts.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(...p.map((v, k) => v - pts[i - 1][k]))); }); return { pts, at, length: at.at(-1) }; };
const sparse = (q, a, b, step = 0.006) => { const out = []; for (let s = a; s < b; s += step) out.push(along(q, s)); out.push(along(q, b)); return out; };
/** One way out. end: how far it is to the muscle. */
export const ways = one(() => {
  const neck = toShin.at[toShin.pts.findIndex((p) => p[1] < 0.386)];
  return {
    C3: road([...from(1.512), ...OUT.C3]), C3b: road([...from(1.512), ...OUT.C3].map(([x, y, z]) => [-x, y, z])), C5: road([...from(1.497), ...OUT.C5]), C7: road([...from(1.468), ...OUT.C7]),
    L3: road(sparse(kick, 0, kick.length)), L5: road([...sparse(toShin, 0, neck), ...OUT.toe.slice(1)]),
    // From the lowest part of the cord, down among the other roots, to the first hole in the sacrum.
    S1: road([...from(1.108), [-0.0046, 1.085, -0.0262], [-0.0036, 1.055, -0.0232], [-0.0032, 1.02, -0.0242], [-0.003, 0.985, -0.0315], [-0.003, 0.966, -0.0425], ...OUT.S1.slice(1)]),
  };
});
/** Draws a level's way out, and sends an order along it every few seconds. age: seconds since it began. Returns how hard the muscle is pulling, 0 to 1. */
export function order(name, age, { go = (q) => q, every = 3.4, size = 0.011, r = 0.0016, dye = "#ffc15a", lag = 0, hot = C.out } = {}) {
  const q = ways()[name]; cable("way" + name, q, (k, s) => r * (0.55 + 0.45 * ramp(s, 0.02, 0.09)), dye, { fire: 0, thin: 1.35 }); wireOn("way" + name, 1, { base: 1.3 });
  const secs = 0.75 + q.length * 0.75, a = ((age - lag) % every + every) % every; if (age < lag) return 0;
  const s = q.length * ease(a / secs); if (a < secs) { const p = go(along(q, s)); w.over.add(...p, size, hexOf(hot), 0.85); for (let k = 1; k < 9; k++) { const b = s - k * size * 0.5; if (b < 0) break; w.dots.add(...go(along(q, b)), size * (1 - k / 11), hexOf(hot), 0.5 * (1 - k / 10)); } }
  return ramp(a, secs - 0.05, secs + 0.15) * (1 - ramp(a, secs + 1.1, secs + 1.9));
}
/** Something slipping down among the roots below the cord, u from 0 to 1. m: 1 for the right. */
export const slide = (name, u, size, dye, m = 1, k = 1) => { const q = ways()[name], L = { L3: 0.115, L5: 0.155, S1: 0.195 }[name], e = Math.min(1, u * 6, (1 - u) * 6) * k; for (let j = 0; j < 8; j++) { const p = along(q, Math.max(0, u * L - j * size * 0.7)); w.dots.add(p[0] * m, p[1], p[2], size * (j ? 1.2 - j / 8 : 1.7), dye, (j ? 0.55 * (1 - j / 8) : 1) * e); } };
/** The part of the cord above the slice, as a piece of its own that can be lifted away. */
export const cordTop = one(() => {
  const g = w.parts.cord.solid.geometry, pos = g.getAttribute("position").array, nor = g.getAttribute("normal").array, map = new Map(), P = [], N = [], ix = [];
  for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((k) => g.index.array[i + k]); if (t.some((v) => pos[v * 3 + 1] < CUT || pos[v * 3 + 1] > CUT + 0.16)) continue; for (const v of t) { if (!map.has(v)) { map.set(v, P.length / 3); P.push(...pos.slice(v * 3, v * 3 + 3)); N.push(...nor.slice(v * 3, v * 3 + 3)); } ix.push(map.get(v)); } }
  const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(P, 3)); q.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); q.setIndex(ix); part("cordTop", q, "#dcbc9e", "#ffd2b4");
});
/** The outside of the cord above the slice, as clear as glass. */
export const sleeve = one(() => { const P = [], ix = [], n = 72, h = 14; for (let j = 0; j <= h; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; P.push(...inCord(CUT + 0.0004 + 0.03 * (j / h), Math.cos(a) * 0.985, Math.sin(a) * 0.96)); } for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); ix.push(a, b, a + n, b, b + n, a + n); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); part("sleeve", g, "#8a6a60", "#ffd8c0", { clear: 0.004 }); });
const dyes = {}; export const hexOf = (c) => (typeof c === "string" ? (dyes[c] ??= hex(c)) : c);

/* ---------- made things ---------- */
/** Adds something to the parts, so that put() works on it. */
function part(name, geo, col, rim, o = {}) {
  if (!geo.getAttribute("aFold")) geo.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(geo.getAttribute("position").count).fill(1), 1));
  const p = { name, side: 0, now: { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, want: { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, dye: hex(rim), base: { near: 0.002, keep: 1.35 }, near: 0.002, keep: 1.35, half: 0, cut: 9, spot: null, only: 0, rest: [geo.getAttribute("position").array.slice(), geo.getAttribute("normal").array.slice()], geo };
  for (const glass of [false, true]) { const m = new T.Mesh(geo, tissue(col, rim, { near: 0.002, clear: 0.02, ...o, glass })); m.frustumCulled = false; m.renderOrder = glass ? 2 : 0; m.visible = false; m.userData.part = name; w.scene.add(m); if (glass) p.glass = m; else { p.solid = m; m.userData.solid = true; } }
  return (w.parts[name] = p);
}
const joined = (list) => { let n = 0; const pos = [], nor = [], ix = []; for (const g of list) { pos.push(...g.getAttribute("position").array); nor.push(...g.getAttribute("normal").array); for (const i of g.index.array) ix.push(i + n); n += g.getAttribute("position").count; } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g; };
/** Puts a made thing somewhere. The shaders take points as they are, so its points are moved. */
export function place(name, m) {
  const p = w.parts[name], [pos, nor] = [p.geo.getAttribute("position"), p.geo.getAttribute("normal")], v = new T.Vector3(), N = new T.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < pos.count; i++) { v.fromArray(p.rest[0], i * 3).applyMatrix4(m).toArray(pos.array, i * 3); v.fromArray(p.rest[1], i * 3).applyMatrix3(N).normalize().toArray(nor.array, i * 3); }
  pos.needsUpdate = nor.needsUpdate = true;
}
/** A reflex hammer. Its tip is at the middle, pointing along z, and its handle runs along y. */
export const hammer = one(() => {
  const head = new T.CylinderGeometry(0.019, 0.019, 0.02, 36, 1); head.rotateZ(Math.PI / 2);
  const shape = new T.Shape([new T.Vector2(0, 0), new T.Vector2(-0.026, 0.012), new T.Vector2(-0.026, -0.012)].reverse()), wedge = new T.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.0035, bevelThickness: 0.0035, bevelSegments: 5, curveSegments: 4 }); wedge.translate(-0.004, 0, -0.007); wedge.rotateY(-Math.PI / 2);
  const w2 = wedge.index ? wedge : (() => { const g = wedge.clone(); g.setIndex(Array.from({ length: g.getAttribute("position").count }, (_, i) => i)); return g; })();
  part("rubber", joined([w2]), "#e0552f", "#ffb090", { wet: 0.6 });
  const rod = new T.CylinderGeometry(0.0028, 0.0034, 0.17, 20); rod.translate(0, -0.085, -0.021); const knob = new T.SphereGeometry(0.0062, 20, 14); knob.scale(1, 1.6, 1); knob.translate(0, -0.172, -0.021); const collar = new T.CylinderGeometry(0.0046, 0.0046, 0.02, 20); collar.translate(0, -0.012, -0.021);
  part("steel", joined([rod, knob, collar]), "#a9b2c4", "#e8f0ff", { wet: 1 });
});
/** A needle, its tip at the middle and the rest of it behind along -z. */
export const needle = one(() => { const a = new T.CylinderGeometry(0.0011, 0.0011, 0.088, 14); a.rotateX(Math.PI / 2); a.translate(0, 0, -0.046); const tip = new T.ConeGeometry(0.0011, 0.005, 14); tip.rotateX(Math.PI / 2); tip.translate(0, 0, -0.0005); const hub = new T.CylinderGeometry(0.0046, 0.003, 0.016, 20); hub.rotateX(Math.PI / 2); hub.translate(0, 0, -0.095); part("needle", joined([a, tip]), "#c4ccdc", "#ffffff"); part("hub", joined([hub]), "#3c9ab0", "#a8f0ff"); });
/** One of the sensors in a muscle, drawn many times its size: a few fine fibres with a nerve ending wound round the middle. It lies along the thigh and moves with it. */
export const SENSOR = [-0.099, 0.655, 0.0305];
const TILT = V([0.0025, 0.045, -0.004]).normalize();
export const sensor = one(() => {
  const at = (x, y, z) => V([x, y, z]).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), TILT)).add(V(SENSOR)).toArray(), O = { foot: "0.0", hip: "1.0" };
  const fibre = Array.from({ length: 6 }, (_, i) => { const a = i * 1.047; return { pts: Array.from({ length: 31 }, (_, k) => { const u = k / 15 - 1, b = 0.0017 * (1 - 0.62 * u * u); return at(Math.cos(a + u) * b, u * 0.026, Math.sin(a + u) * b); }), r: () => 0.0007 }; });
  const coil = [{ pts: Array.from({ length: 220 }, (_, k) => { const u = k / 110 - 1, a = u * 26; return at(Math.cos(a) * 0.0033, u * 0.0105, Math.sin(a) * 0.0033); }), r: () => 0.00062 }];
  part("fibres", tubes(fibre, 10), "#b8524a", "#ffb0a0", O); part("coil", tubes(coil, 10), "#3e78b8", "#a8d0ff", O);
});

/* ---------- the big toe ---------- */
const TOE = [-0.0665, 0.0225, 0.0825];
const toes = one(() => {
  const g = w.parts.foot.solid.geometry, pos = g.getAttribute("position"), nor = g.getAttribute("normal"), n = pos.count, up = Array.from({ length: n }, (_, i) => i), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const at = new Map(); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((c) => Math.round(pos.array[i * 3 + c] * 2e4)).join(); if (at.has(k)) up[f(i)] = f(at.get(k)); else at.set(k, i); }
  for (let i = 0; i < g.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => f(g.index.array[i + k])); up[b] = a; up[f(c)] = a; }
  const sum = {}; for (let i = 0; i < n; i++) { const s = (sum[f(i)] ??= [0, 0, 0, []]); s[0] += pos.array[i * 3]; s[1] += pos.array[i * 3 + 2]; s[2]++; s[3].push(i); }
  const mine = Object.values(sum).filter((s) => s[0] / s[2] > -0.089 && s[1] / s[2] > 0.088).flatMap((s) => s[3]);
  return { g, mine, pos: pos.array.slice(), nor: nor.array.slice() };
});
/** The tendon that lifts it, which has to go up with it. */
const cord5 = one(() => { const g = w.parts.toe.solid.geometry, P = g.getAttribute("position").array; const mine = []; for (let i = 0; i < P.length / 3; i++) if (P[i * 3] < 0 && P[i * 3 + 1] < 0.06 && P[i * 3 + 2] > TOE[2] - 0.006) mine.push(i); return { g, mine, pos: P.slice(), nor: g.getAttribute("normal").array.slice() }; });
let bent = 0, asked = -1; const home = one(() => { before(() => { if (bent && asked !== now.clock) bigToe(0); }); return 1; });
/** Lifts the right big toe at its knuckle, by so many radians. */
export function bigToe(a) {
  asked = now.clock; home();
  if (Math.abs(a - bent) < 1e-4) return; bent = a; for (const t of [toes(), cord5()]) { const c = Math.cos(a), s = -Math.sin(a), P = t.g.getAttribute("position").array, N = t.g.getAttribute("normal").array;
  for (const i of t.mine) { const k = i * 3, y = t.pos[k + 1] - TOE[1], z = t.pos[k + 2] - TOE[2]; P[k + 1] = TOE[1] + c * y - s * z; P[k + 2] = TOE[2] + s * y + c * z; const [ny, nz] = [t.nor[k + 1], t.nor[k + 2]]; N[k + 1] = c * ny - s * nz; N[k + 2] = s * ny + c * nz; }
  t.g.getAttribute("position").needsUpdate = t.g.getAttribute("normal").needsUpdate = true; }
}

const turn3 = ([x, y, z], [, b, c], t) => { const C0 = Math.cos(t), S0 = Math.sin(t), dy = y - b, dz = z - c; return [x, b + C0 * dy - S0 * dz, c + S0 * dy + C0 * dz]; };
/** Where a point on the right leg is, however the knee and hip are bent. */
export const posed = (p) => { const q = turn3(p, [0, 0.4516, -0.0363], uKnee.value * ramp(p[1], 0.476, 0.424)); return uHip.value ? turn3(q, [0, 0.86, -0.005], uHip.value * ramp(p[1], 0.88, 0.8)) : q; };
/** Just below the kneecap, on the tendon. */
export const TENDON = [-0.083, 0.41, 0.0065];
/** The hammer, age seconds after it starts to fall: it lands at 0.2, and bounces away. Before that it waits, raised. */
export const strike = (age, show = 1, to = null) => {
  hammer(); const up = age < 0 ? 1 + 0.06 * Math.sin(now.clock * 1.3) : age < 0.2 ? 1 - (age / 0.2) ** 2.2 : 0.62 * ease((age - 0.2) / 0.32), tip = to?.tip ?? posed(TENDON), z = V(to?.z ?? [0.12, -0.1, -1]).normalize(), h0 = V(to?.h ?? [-0.62, 0.78, 0]), h = h0.clone().addScaledVector(z, -h0.dot(z)).normalize(), y = h.clone().negate(), x = y.clone().cross(z);
  const m = new T.Matrix4().makeBasis(x, y, z).setPosition(V(tip)), pivot = V(tip).addScaledVector(h, 0.26), r = new T.Matrix4().makeTranslation(...pivot.toArray()).multiply(new T.Matrix4().makeRotationAxis(x, -0.72 * up)).multiply(new T.Matrix4().makeTranslation(...pivot.clone().negate().toArray()));
  const all = r.multiply(m).multiply(new T.Matrix4().makeScale(1.3, 1.3, 1.3)); place("rubber", all); place("steel", all); for (const n of ["rubber", "steel"]) Object.assign(w.parts[n].want, { s: show });
  const hit = age - 0.2; if (hit > 0 && hit < 0.5) w.over.add(...tip, 0.02 + 0.05 * hit, hexOf("#fff0dd"), 0.9 * Math.exp(-hit * 9));
};
/** How far a hanging leg swings after a tap, so many seconds ago: up at once, then loosely back and forth. */
export const swing = (age) => (age <= 0 ? 0 : age < 0.2 ? Math.sin((age / 0.2) * Math.PI * 0.5) ** 1.5 : Math.exp(-(age - 0.2) * 1.25) * Math.cos((age - 0.2) * 5.6) * (Math.cos((age - 0.2) * 5.6) < 0 ? 0.55 : 1));
export { clamp, ease, V, T };
