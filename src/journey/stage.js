// The picture: drawing it, moving through it, turning it by hand, and finding out what was tapped.
import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { build, C, ease } from "./world.js";
import { hex, load, uFoot, uHip, uKnee, uView, V, world } from "./gfx.js";

T.ColorManagement.enabled = false;
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;

export const canvas = document.getElementById("view");
export const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
gl.outputColorSpace = T.LinearSRGBColorSpace;
gl.setClearColor(0x04040a, 1);
export const cam = new T.PerspectiveCamera(50, 1, 0.0002, 9);

/* ---------- what happens to a picture once it's drawn ---------- */
/** The picture as it's drawn, brighter than a screen can show. Its edges are smoothed once, here, and not again at every step. */
const raw = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
/** The glow round bright things. The one that comes with three adds itself to the picture, which on a phone means smoothing the whole of it again. This one stops before that, and `last` adds the two together. */
class Glow extends UnrealBloomPass {
  make(from) {
    const quad = this._fsQuad, draw = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.clear(); quad.render(gl); };
    this.highPassUniforms.tDiffuse.value = from; this.highPassUniforms.luminosityThreshold.value = this.threshold; draw(this.materialHighPassFilter, this.renderTargetBright);
    let was = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const m = this.separableBlurMaterials[i], u = m.uniforms, [a, b] = [this.renderTargetsHorizontal[i], this.renderTargetsVertical[i]];
      u.colorTexture.value = was.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, a);
      u.colorTexture.value = a.texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, b); was = b;
    }
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; u.bloomTintColors.value = this.bloomTintColors; draw(this.compositeMaterial, this.renderTargetsHorizontal[0]);
    return this.renderTargetsHorizontal[0].texture;
  }
}
const glow = new Glow(new T.Vector2(4, 4), 0.5, 0.72, 1.05);
/** The picture as it was, kept while it melts into the next one. Two, as one can be part of the way through when the next begins. */
const kept = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }));
const shared = { tPic: { value: raw.texture }, tGlow: { value: null }, tKept: { value: kept[0].texture }, uKept: { value: 0 }, uRush: { value: 0 }, uTime: world.uTime };
const FLAT_V = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const TONED = /* glsl */ `
  varying vec2 vUv; uniform sampler2D tPic; uniform sampler2D tGlow; uniform sampler2D tKept; uniform float uKept; uniform float uRush; uniform float uTime;
  vec3 toned() {
    vec2 d = vUv - 0.5, o = d * dot(d, d) * 0.035 * uRush;
    vec3 c = texture2D(tPic, vUv).rgb; if (uRush > 0.02) c = vec3(texture2D(tPic, vUv + o).r, c.g, texture2D(tPic, vUv - o).b);
    c += texture2D(tGlow, vUv).rgb;
    // Bright things are brought into range by their strongest colour, so a red light stays red. Only the very brightest pale a little.
    float m = max(max(c.r, c.g), max(c.b, 1e-4)), t = 1.0 - exp(-m * 1.45);
    c = mix(c / m, vec3(1.0), 0.38 * smoothstep(1.2, 5.0, m)) * t;
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
    return uKept > 0.0 ? mix(c, texture2D(tKept, vUv).rgb, uKept) : c;
  }`;
const flat = (main) => new T.ShaderMaterial({ uniforms: shared, vertexShader: FLAT_V, fragmentShader: `${TONED} void main() { ${main} }`, depthTest: false, depthWrite: false });
/** Whether one picture is still melting into another. */
export const calmly = () => melt.for > 0;
const quad = new FullScreenQuad(), keepIt = flat("gl_FragColor = vec4(toned(), 1.0);");
const last = flat(`vec3 c = toned(); vec2 d = vUv - 0.5; c *= 1.0 - 0.45 * smoothstep(0.16, 0.62, dot(d, d));
  // A trace of noise, so that the dark has no steps in it.
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(c + (g - 0.5) * 0.010, 1.0);`);
/** `sharp`: how many pixels are drawn for each one of the page's. The canvas itself never changes size for it, so nothing blinks. */
export const size = { W: 0, H: 0, full: Math.min(2, devicePixelRatio || 1), sharp: Math.min(matchMedia("(pointer: coarse)").matches ? 1.6 : 2, devicePixelRatio || 1) };
export function fit() {
  size.W = innerWidth; size.H = innerHeight;
  const { W, H, sharp } = size, [x, y] = [Math.round(W * sharp), Math.round(H * sharp)];
  if (gl.domElement.width !== Math.floor(W * size.full) || gl.domElement.height !== Math.floor(H * size.full)) { gl.setPixelRatio(size.full); gl.setSize(W, H, false); }
  raw.setSize(x, y); glow.setSize(x / 2, y / 2); for (const k of kept) { k.setSize(x, y); gl.initRenderTarget(k); } shared.uKept.value = 0; shared.tGlow.value = null; melt.for = 0;
  uView.value.set(x, y); cam.aspect = W / H;
}
/** One picture melts into the next, over so many seconds. */
const melt = { at: 0, for: 0 };
function keep(secs) {
  if (!shared.tGlow.value) return;
  quad.material = keepIt; gl.setRenderTarget(kept[1]); quad.render(gl); kept.reverse(); shared.tKept.value = kept[0].texture; shared.uKept.value = 1; melt.at = 0; melt.for = secs;
}
export const tall = () => size.W < size.H;

export let w;
export async function open(tell) {
  const geo = await load(tell);
  w = build(geo);
  fit();
}
/** Draws everything there is once, a few things at a time and out of sight, so that nothing has to be built or sent to the graphics chip on the way. */
export async function ready(tell) {
  const all = [], were = []; w.scene.traverse((o) => { were.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; if (o.isMesh || o.isLine || o.isPoints) all.push([o]); });
  await gl.compileAsync(w.scene, cam).catch(() => {}); for (const [o] of all) o.visible = false;
  const { sharp } = size, hook = w.scene.onBeforeRender; size.sharp = 0.1; fit(); w.scene.onBeforeRender = () => {}; // What it does before each picture would hide them again.
  for (let i = 0; i < all.length; i += 6) { const few = all.slice(i, i + 6); for (const [o] of few) o.visible = true; render(0); for (const [o] of few) o.visible = false; tell(Math.min(1, (i + 6) / all.length)); await new Promise((f) => setTimeout(f)); }
  keep(0.1); render(0.2); for (const [o, v, f] of were) { o.visible = v; o.frustumCulled = f; } w.scene.onBeforeRender = hook; size.sharp = sharp; fit();
}

/* ---------- what's on show ---------- */
const LOBES = ["frontal", "parietal", "temporal", "occipital", "motor", "sensory"];
const GROUPS = { lobes: LOBES, cortex: [...LOBES, "deep"], stem: ["midbrain", "pons", "medulla"], brain: [...LOBES, "deep", "callosum", "cerebellum", "midbrain", "pons", "medulla"], inner: ["callosum", "ganglia", "thalamus", "hypothalamus", "hippocampus"], cranial: Array.from({ length: 12 }, (_, i) => `cn${i + 1}`), bones: ["skull", "skeleton", "spine", "pelvis", "leftLeg", "femur", "patella", "shin", "foot"], leg: ["femur", "patella", "shin", "foot"], pns: ["roots", "trunkNerves", "armNerves", "legNerves"] };
export const names = (k) => k.split(" ").flatMap((x) => GROUPS[x] ?? [x]);
const DIM = { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 };
/** Starts a new list of what to show. Whatever isn't named fades away. */
export function clear() {
  for (const p of Object.values(w.parts)) { p.want = { ...DIM }; p.look = null; p.near = p.base.near; p.keep = p.base.keep; p.named = false; p.spot = null; p.away = null; }
  for (const m of Object.values(w.line)) { m.userData.want = 0; m.material.uniforms.uBase.value = m.userData.base; m.material.uniforms.uGone.value = 99; m.material.uniforms.uTill.value = 99; }
  w.first.want = w.second.want = 0; w.mineWant = w.nextWant = 0; w.mine.material.uniforms.uTill.value = w.next.material.uniforms.uTill.value = 99;
  now.foot = 0; now.knee = 0; now.hip = 0;
}
/** put("thalamus callosum", { s: 1, glow: 0.8, dye: "#3e9bff" }). s is solid, g is glass, both 0 to 1. */
export function put(which, o = {}) {
  if (!which) return;
  for (const n of names(which)) {
    const p = w.parts[n]; if (!p) throw new Error("No part called " + n);
    if (!p.named) { p.named = true; p.half = 0; p.cut = 9; p.above = 0; p.only = p.side; } // Half a part stays half while it fades away.
    for (const k in DIM) if (o[k] !== undefined) p.want[k] = o[k];
    if (o.dye) p.look = o.dye; if (o.near !== undefined) p.near = o.near; if (o.keep !== undefined) p.keep = o.keep;
    if (o.half !== undefined) p.half = o.half; if (o.cut !== undefined) p.cut = o.cut; if (o.spot) p.spot = o.spot; if (o.only !== undefined) p.only = o.only; if (o.away) p.away = o.away; if (o.above) p.above = o.above;
  }
}
/** The same for bundles of fibres: thread("touch", 1, { base, fire, gone }). */
export function thread(which, k, o = {}) { for (const n of which.split(" ")) { const m = w.line[n], u = m.material.uniforms; m.userData.want = k; if (o.base !== undefined) u.uBase.value = o.base; if (o.fire !== undefined) u.uFire.value = o.fire; if (o.gone !== undefined) u.uGone.value = o.gone; if (o.speed !== undefined) u.uSpeed.value = o.speed; if (o.till !== undefined) u.uTill.value = o.till; } }

const dyes = {}; const dye = (c) => (typeof c === "string" ? (dyes[c] ??= hex(c)) : c);
/** Moves everything towards what's wanted. `snap` does it at once. */
function settle(dt, tau) {
  const k = tau ? 1 - Math.exp(-dt / tau) : 1;
  for (const p of Object.values(w.parts)) {
    const n = p.now, t = p.want;
    if (now.plain) t.glow = 0;
    for (const q in DIM) { n[q] += (t[q] - n[q]) * k; if (Math.abs(n[q] - t[q]) < 0.004) n[q] = t[q]; }
    p.solid.visible = n.s > 0.01; p.glass.visible = n.g > 0.01;
    if (!p.solid.visible && !p.glass.visible) continue;
    if (p.look) p.dye.lerp(dye(p.look), n.glow < 0.05 ? 1 : k);
    for (const m of [p.solid, p.glass]) {
      if (!m.visible) continue;
      const u = m.material.uniforms, glass = m === p.glass;
      u.uShow.value = glass ? n.g : n.s; u.uGlow.value = n.glow; u.uBusy.value = n.busy; u.uPull.value = n.pull; u.uMap.value = n.map; u.uDye.value.copy(p.dye); u.uNear.value = p.near; u.uKeep.value = p.keep; const fading = t.glow === 0 && n.glow > 0.02; if (!fading) u.uSide.value = p.only;
      if (p.half) u.uClip.value.set(-p.half, 0, 0, 0.0004); else if (p.above) u.uClip.value.set(0, -1, 0, -p.above); else u.uClip.value.set(0, 1, 0, p.cut);
      if (p.spot) u.uSpot.value.set(...p.spot); else if (!fading) u.uSpot.value.w = 0; // A lit patch fades where it is, and doesn't spread over the whole part first.
      if (p.away) u.uAway.value.set(...p.away); else u.uAway.value.set(0, 0, 0, 0);
    }
  }
  for (const m of Object.values(w.line)) { const u = m.material.uniforms.uShow; u.value += (m.userData.want - u.value) * k; if (Math.abs(u.value - m.userData.want) < 0.004) u.value = m.userData.want; m.visible = u.value > 0.004; }
  for (const x of [w.first, w.second]) { const u = x.mat.uniforms.uShow; u.value += (x.want - u.value) * k; if (Math.abs(u.value - x.want) < 0.004) u.value = x.want; for (const m of x.meshes) m.visible = u.value > 0.01; x.push.visible = u.value > 0.1; }
  for (const [m, q] of [[w.mine, "mineWant"], [w.next, "nextWant"]]) { const u = m.material.uniforms.uShow; u.value += (w[q] - u.value) * k; if (Math.abs(u.value - w[q]) < 0.004) u.value = w[q]; m.visible = u.value > 0.01; }
}

/* ---------- the camera ---------- */
export const now = { dt: 0, clock: 0, rush: 0, hip: 0, foot: 0, knee: 0, flash: 0, cut: 0, soft: 0, lift: 0, liftTo: 0, back: 1, backTo: 1, slide: 0, slideTo: 0, turn: 0, tilt: 0, zoom: 1, turnTo: 0, tiltTo: 0, zoomTo: 1, u: 1, from: null, shot: null, dust: 0 };
const Y = new T.Vector3(0, 1, 0);
/** A view of a place from a distance. az 0 is from the front of the body, 90 from its left, 180 from behind. */
export function shot(at, d, az = 0, el = 0, o = {}) {
  const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180], away = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  const up = o.up ? V(o.up) : Y, m = new T.Matrix4().lookAt(away, new T.Vector3(), up);
  // fit: how many metres have to fit in the space the words leave free.
  const k = tall() ? (o.tall ?? 1.42) : 1, free = size.H - 2 * now.liftTo - 74, D = o.fit ? (o.fit / 2 / Math.tan(((o.fov ?? 44) * Math.PI) / 360)) * (size.H / Math.max(200, free)) : d * k * now.back;
  // wide: how many have to fit across.
  const room = size.W - (size.W >= 900 && now.slideTo ? 480 : 30), across = o.wide ? (o.wide / 2 / Math.tan(((o.fov ?? 44) * Math.PI) / 360)) * (size.H / room) : 0;
  return { at: V(at), d: Math.max(D, across), q: new T.Quaternion().setFromRotationMatrix(m), fov: o.fov ?? 44, fog: o.fog ?? 0.22 / d, close: o.close ?? Math.min(0.02, d * 0.3), near: o.near ?? d * 0.02 };
}
/** Sets off for somewhere new from wherever it is now. The way it was already going dies away as it does, so it never stops dead first. */
export function depart(secs = 1.7) { now.from = now.shot && { ...now.shot, at: now.shot.at.clone(), q: now.shot.q.clone() }; now.u = now.from && !calm ? 0 : 1; now.secs = secs; now.fresh = !!now.from; if (calm) now.cut = 1; drift.copy(way); drift.t = 0; now.turnTo = Math.round(now.turnTo / (Math.PI * 2)) * Math.PI * 2; now.tiltTo = 0; now.zoomTo = 1; }
/** Which way the view is moving, and how fast: along, in or out, and round. */
class Way { at = new T.Vector3(); z = 0; r = new T.Vector3(); t = 9; copy(o) { this.at.copy(o.at); this.z = o.z; this.r.copy(o.r); return this; } none() { this.at.set(0, 0, 0); this.z = 0; this.r.set(0, 0, 0); return this; } }
const way = new Way(), drift = new Way(), COAST = 0.42;
const spin = (q, v) => { if (q.w < 0) { q.x *= -1; q.y *= -1; q.z *= -1; q.w *= -1; } const s = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(s, q.w); return v.set(q.x, q.y, q.z).multiplyScalar(s > 1e-9 ? a / s : 2); };
const gapQ = new T.Quaternion(), axis = new T.Vector3();
/** How far apart two views are, as the eye would see it. */
const apart = (a, b) => ({ far: a.at.distanceTo(b.at) / Math.max(a.d, b.d), turn: 2 * Math.acos(Math.min(1, Math.abs(a.q.dot(b.q)))), grow: Math.abs(Math.log(b.d / a.d)) });
let lit = 0;
/** Says how to get to the next view. Somewhere that isn't in the same place at all, or is round the far side of something else, melts into view, because flying there would show nothing on the way. So does most of going back (now.leap), because the way there was made to be seen going forwards. A view that jumps without saying so is flown to. Returns whether this is a new picture. */
function plan(dt, want) {
  let cut = now.cut || !now.shot; now.cut = 0; const leap = now.leap; now.leap = 0;
  const g = now.shot && apart(now.shot, want);
  if (now.fresh && now.from && !cut) { now.fresh = false; if (g.far > 4.5 || (g.far > 1 && g.turn > 1.5) || (leap && (g.far > 1 || g.turn > 1.4 || g.grow > 1.2))) cut = 1; else now.secs = Math.min(3.8, Math.max(now.secs, (g.turn * 57.3) / 38, g.grow / 1.5, g.far / 1.6)); }
  else if (now.wanted && !cut) {
    const j = apart(now.wanted, want), pace = (j.far + j.turn + j.grow) / Math.max(dt, 1 / 60);
    if (pace > 0.4 + 3 * (now.pace ?? 0)) { if (j.far > 1.6 || j.turn > 1.3 || j.grow > 1.6) cut = 1; else { const was = now.turnTo, t = now.tiltTo, z = now.zoomTo; depart(Math.min(2.6, 1 + 2 * (j.far + j.turn + j.grow))); now.fresh = false; now.turnTo = was; now.tiltTo = t; now.zoomTo = z; } now.pace = 0; } else now.pace = pace;
  }
  now.wanted = { at: want.at.clone(), d: want.d, q: want.q.clone() };
  if (cut) { now.cuts = (now.cuts ?? 0) + 1; now.u = 1; now.fresh = false; now.pace = 0; drift.t = 9; if (now.shot) keep(calm ? 0.35 : 0.95); } else if (now.soft && melt.for === 0) keep(now.soft);
  now.soft = 0; return !!cut;
}
const mixShot = (a, b, u) => {
  const e = u * u * u * (u * (6 * u - 15) + 10), far = a.at.distanceTo(b.at), big = Math.max(a.d, b.d);
  const hop = clamp((far / big - 0.6) / 3) * Math.min(1.1, Math.log(1 + far / big) * 0.55);
  const d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e) + hop * Math.sin(Math.PI * e));
  // Closing in on something small, it moves along at the pace the picture is growing, so it seems to fly straight there.
  const r = Math.log(b.d / a.d), way = Math.abs(r) > 0.02 ? lerp((Math.exp(r * e) - 1) / (Math.exp(r) - 1), e, clamp(hop / 0.25)) : e;
  return { at: a.at.clone().lerp(b.at, way), d, q: a.q.clone().slerp(b.q, e), fov: lerp(a.fov, b.fov, e), fog: Math.exp(lerp(Math.log(a.fog), Math.log(b.fog), e)), close: Math.exp(lerp(Math.log(a.close), Math.log(b.close), e)), near: Math.exp(lerp(Math.log(a.near), Math.log(b.near), e)) };
};
/** Where the view would have got to by now, slowing down, if nothing had sent it elsewhere. Setting off from there, instead of from where it was, means a move that's interrupted never brakes. */
const coast = (from, dt) => {
  drift.t += dt; const g = COAST * (1 - Math.exp(-drift.t / COAST)), a = drift.r.length() * g, q = from.q.clone(); if (a > 1e-7) q.premultiply(gapQ.setFromAxisAngle(axis.copy(drift.r).normalize(), a));
  return { ...from, at: from.at.clone().addScaledVector(drift.at, g * Math.exp(drift.z * g)), d: from.d * Math.exp(drift.z * g), q };
};
const eyeWas = new T.Vector3(), Q = new T.Quaternion();
function aim(dt, want, cut) {
  if (now.u < 1) now.u = Math.min(1, now.u + dt / now.secs);
  const s = now.u < 1 && now.from ? mixShot(coast(now.from, dt), want, now.u) : { ...want, at: want.at.clone(), q: want.q.clone() };
  if (cut || !now.shot || dt <= 0) way.none(); else { way.at.copy(s.at).sub(now.shot.at).divideScalar(dt); way.z = Math.log(s.d / now.shot.d) / dt; spin(gapQ.copy(now.shot.q).invert().premultiply(s.q), way.r).divideScalar(dt); const m = way.at.length() / s.d; if (m > 3) way.at.multiplyScalar(3 / m); }
  now.shot = s;
  const k = 1 - Math.exp(-dt * 9);
  for (const q of ["turn", "tilt", "zoom"]) now[q] += (now[q + "To"] - now[q]) * k;
  now.back += (now.backTo - now.back) * (1 - Math.exp(-dt * 3));
  now.lift += (now.liftTo - now.lift) * (1 - Math.exp(-dt * 5)); now.slide += (now.slideTo - now.slide) * (1 - Math.exp(-dt * 5));
  cam.quaternion.copy(s.q).multiply(Q.setFromAxisAngle(Y, now.turn)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), now.tilt));
  const d = s.d * now.zoom;
  cam.position.set(0, 0, d).applyQuaternion(cam.quaternion).add(s.at);
  cam.fov = s.fov; cam.near = Math.max(0.00012, Math.min(0.02, s.near)); cam.far = 9;
  const { W, H } = size;
  if (Math.abs(now.lift) + Math.abs(now.slide) > 0.5) cam.setViewOffset(W, H, -now.slide, now.lift, W, H); else cam.clearViewOffset();
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  world.uFog.value = s.fog; world.uClose.value = s.close;
  world.uKey.value.set(-0.5, 0.7, 0.51).applyQuaternion(cam.quaternion);
  const v = cam.position.clone().sub(eyeWas); eyeWas.copy(cam.position);
  const speed = dt > 0 ? v.length() / dt : 0, fast = clamp(speed / Math.max(0.004, d) / 7) * (now.dust ? 1 : 0.35);
  now.rush += (fast - now.rush) * (1 - Math.exp(-dt * 5));
  const u = w.specks.material.uniforms;
  u.uBox.value = Math.max(0.004, d * 6); u.uGo.value.copy(v.divideScalar(Math.max(dt, 1e-3))).multiplyScalar(calm ? 0 : 0.035); u.uShow.value = now.dust * (0.18 + 0.75 * now.rush);
  shared.uRush.value = calm ? 0 : now.rush; glow.strength = 0.85 + 0.25 * now.rush;
  if (melt.for) { melt.at += dt; const e = clamp(melt.at / melt.for); shared.uKept.value = 1 - e * e * (3 - 2 * e); if (e === 1) melt.for = 0; }
}

/* ---------- each frame ---------- */
/** scene(dt) says what to show and returns the view. quick: how soon things should follow. */
export function paint(dt, scene, quick = 0.35) {
  now.clock += dt; world.uTime.value = now.clock;
  clear(); w.dots.begin(); w.over.begin(); world.uShine.value = 0; now.dust = 0; world.uTick.value = (world.uTick.value + 0.61803) % 1;
  now.dt = dt;
  const want = scene(dt), cut = plan(dt, want);
  // A lamp comes on and goes off quickly, but not within one picture.
  lit += (world.uShine.value - lit) * (1 - Math.exp(-dt * 12)); world.uShine.value = lit;
  settle(dt, cut ? 0 : quick); aim(dt, want, cut);
  w.dots.end(); w.over.end();
  uFoot.value += (now.foot - uFoot.value) * (1 - Math.exp(-dt * 14)); uKnee.value += (now.knee - uKnee.value) * (1 - Math.exp(-dt * 18)); uHip.value = now.hip;
}
export const render = () => { gl.setRenderTarget(raw); gl.clear(); gl.render(w.scene, cam); shared.tGlow.value = glow.make(raw.texture); quad.material = last; gl.setRenderTarget(null); quad.render(gl); };

/** Forgets everything that's been shown. */
export function fresh() { clear(); settle(0, 0); Object.assign(now, { shot: null, wanted: null, from: null, u: 1, clock: 0, flash: 0, cut: 0, soft: 0, rush: 0, fresh: false }); way.none(); drift.t = 9; melt.for = 0; shared.uKept.value = 0; }

/* ---------- hands on it ---------- */
const fingers = new Map(); let gap = 0, moved = 0, tapped = null;
export const onTap = (f) => { tapped = f; };
export let touched = () => {}; export const onTouch = (f) => { touched = f; };
// Pulling a phone's own panel down from the top edge starts on the picture, and mustn't turn it.
canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && e.clientY < 24) return; canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; gap = 0; });
canvas.addEventListener("pointermove", (e) => {
  const was = fingers.get(e.pointerId); if (!was) return;
  const [dx, dy] = [e.clientX - was[0], e.clientY - was[1]]; fingers.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (fingers.size === 1) { if (moved > 6) { now.turnTo -= dx * 0.0075; now.tiltTo = clamp(now.tiltTo - dy * 0.0065, -1.3, 1.3); touched(); } }
  else { const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) now.zoomTo = clamp((now.zoomTo * gap) / g, 0.35, 2.4); gap = g; touched(); }
});
const up = (e) => { if (fingers.delete(e.pointerId) && moved < 9 && e.type === "pointerup" && !fingers.size) tapped?.(e.clientX, e.clientY); gap = 0; };
canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
canvas.addEventListener("wheel", (e) => { e.preventDefault(); now.zoomTo = clamp(now.zoomTo * Math.exp(e.deltaY * 0.0012), 0.35, 2.4); touched(); }, { passive: false });

const ray = new T.Raycaster();
/** The part under a point on the screen. Thin things, such as nerves, needn't be hit exactly. */
export function pick(x, y, allow) {
  const try1 = (px, py) => {
    ray.setFromCamera(new T.Vector2((px / size.W) * 2 - 1, 1 - (py / size.H) * 2), cam);
    let best = null;
    for (const p of Object.values(w.parts)) {
      if (allow && !allow(p.name)) continue;
      const m = p.now.s > 0.4 ? p.solid : p.now.g > 0.3 ? p.glass : null; if (!m) continue;
      for (const h of ray.intersectObject(m, false)) {
        if (h.distance < cam.near || (p.half && h.point.x * p.half < 0) || h.point.y > p.cut) continue;
        // Glass gives way to anything solid behind it.
        const far = h.distance + (m === p.glass ? 5 : 0);
        if (!best || far < best.far) best = { far, name: p.name, at: h.point };
        break;
      }
    }
    return best;
  };
  const direct = try1(x, y); if (direct && direct.far < 5) return direct;
  for (const q of [9, 18]) for (let i = 0; i < 8; i++) { const h = try1(x + Math.cos(i * 0.785) * q, y + Math.sin(i * 0.785) * q); if (h && h.far < 5) return h; }
  return direct;
}
/** Where a place in the body is on the screen. */
const sp = new T.Vector3();
export const onScreen = (p) => { sp.set(...p).project(cam); return { x: (sp.x * 0.5 + 0.5) * size.W, y: (0.5 - sp.y * 0.5) * size.H, z: sp.z }; };
export { C, ease, hex, V, world };
