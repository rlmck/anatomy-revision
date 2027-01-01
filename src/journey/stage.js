// The picture: drawing it, moving through it, turning it by hand, and finding out what was tapped.
import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { build, C, ease } from "./world.js";
import { hex, load, uFoot, uHip, uKnee, uView, V, world } from "./gfx.js";

T.ColorManagement.enabled = false;
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;

export const canvas = document.getElementById("view");
const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
gl.outputColorSpace = T.LinearSRGBColorSpace;
gl.setClearColor(0x04040a, 1);
export const cam = new T.PerspectiveCamera(50, 1, 0.0002, 9);
const comp = new EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.5, 0.72, 1.05);
const last = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: world.uTime, uRush: { value: 0 }, uDim: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime; uniform float uRush; uniform float uDim;
    void main() {
      vec2 d = vUv - 0.5; float r = dot(d, d); vec2 o = d * r * 0.035 * uRush;
      vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      // Bright things are brought into range by their strongest colour, so a red light stays red. Only the very brightest pale a little.
      float m = max(max(c.r, c.g), max(c.b, 1e-4)), t = 1.0 - exp(-m * 1.45);
      c = mix(c / m, vec3(1.0), 0.38 * smoothstep(1.2, 5.0, m)) * t;
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
      c *= 1.0 - 0.45 * smoothstep(0.16, 0.62, r);
      // A trace of noise, so that the dark has no steps in it.
      float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
      gl_FragColor = vec4((c + (g - 0.5) * 0.010) * (1.0 - uDim), 1.0);
    }`,
});
export const size = { W: 0, H: 0, sharp: Math.min(2, devicePixelRatio || 1) };
export function fit() {
  size.W = innerWidth; size.H = innerHeight;
  const { W, H, sharp } = size;
  gl.setPixelRatio(sharp); gl.setSize(W, H, false); comp.setPixelRatio(sharp); comp.setSize(W, H); bloom.setSize((W * sharp) / 2, (H * sharp) / 2);
  uView.value.set(W * sharp, H * sharp); cam.aspect = W / H;
}
export const tall = () => size.W < size.H;

export let w;
export async function open(tell) {
  const geo = await load(tell);
  w = build(geo);
  comp.addPass(new RenderPass(w.scene, cam)); comp.addPass(bloom); comp.addPass(last);
  fit();
  // Everything is got ready before the start, so that nothing catches on the way.
  const seen = []; w.scene.traverse((o) => { if (o.isMesh || o.isLine) { seen.push([o, o.visible]); o.visible = true; } });
  gl.compile(w.scene, cam);
  for (const [o, v] of seen) o.visible = v;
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
export const now = { clock: 0, rush: 0, jolt: 0, hip: 0, foot: 0, knee: 0, flash: 0, dark: 0, lift: 0, liftTo: 0, back: 1, backTo: 1, slide: 0, slideTo: 0, turn: 0, tilt: 0, zoom: 1, turnTo: 0, tiltTo: 0, zoomTo: 1, u: 1, from: null, shot: null, dust: 0 };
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
/** Sets off for somewhere new from wherever it is now. */
export function depart(secs = 1.7) { now.from = now.shot && { ...now.shot, at: now.shot.at.clone(), q: now.shot.q.clone() }; now.u = now.from && !calm ? 0 : 1; now.secs = secs; now.fresh = now.u < 1; if (calm) dim(); now.turnTo = Math.round(now.turnTo / (Math.PI * 2)) * Math.PI * 2; now.tiltTo = 0; now.zoomTo = 1; }
let dimmed = 0; const dim = () => { dimmed = 1; };
const mixShot = (a, b, u) => {
  const e = u * u * u * (u * (6 * u - 15) + 10), far = a.at.distanceTo(b.at), big = Math.max(a.d, b.d);
  const hop = clamp((far / big - 0.6) / 3) * Math.min(1.1, Math.log(1 + far / big) * 0.55);
  const d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e) + hop * Math.sin(Math.PI * e));
  // Closing in on something small, it moves along at the pace the picture is growing, so it seems to fly straight there.
  const r = Math.log(b.d / a.d), way = Math.abs(r) > 0.25 && hop < 0.05 ? (Math.exp(r * e) - 1) / (Math.exp(r) - 1) : e;
  return { at: a.at.clone().lerp(b.at, way), d, q: a.q.clone().slerp(b.q, e), fov: lerp(a.fov, b.fov, e), fog: Math.exp(lerp(Math.log(a.fog), Math.log(b.fog), e)), close: Math.exp(lerp(Math.log(a.close), Math.log(b.close), e)), near: Math.exp(lerp(Math.log(a.near), Math.log(b.near), e)) };
};
const eyeWas = new T.Vector3(), Q = new T.Quaternion();
function aim(dt, want) {
  if (now.fresh && now.from) {
    // A long turn takes longer. Somewhere that isn't in the same place at all is cut to, through the dark.
    now.fresh = false; const a = now.from, turn = (2 * Math.acos(Math.min(1, Math.abs(a.q.dot(want.q)))) * 180) / Math.PI;
    if (a.at.distanceTo(want.at) / Math.max(a.d, want.d) > 4.5) { now.u = 1; dim(); } else now.secs = Math.min(3.4, Math.max(now.secs, turn / 38));
  }
  if (now.u < 1) now.u = Math.min(1, now.u + dt / now.secs);
  const s = now.u < 1 && now.from ? mixShot(now.from, want, now.u) : want;
  now.shot = s;
  const k = 1 - Math.exp(-dt * 9);
  for (const q of ["turn", "tilt", "zoom"]) now[q] += (now[q + "To"] - now[q]) * k;
  now.back += (now.backTo - now.back) * (1 - Math.exp(-dt * 3));
  now.lift += (now.liftTo - now.lift) * (1 - Math.exp(-dt * 5)); now.slide += (now.slideTo - now.slide) * (1 - Math.exp(-dt * 5));
  cam.quaternion.copy(s.q).multiply(Q.setFromAxisAngle(Y, now.turn)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), now.tilt));
  const d = s.d * now.zoom;
  cam.position.set(0, 0, d).applyQuaternion(cam.quaternion).add(s.at);
  now.jolt *= Math.exp(-dt * 5);
  if (now.jolt > 0.002 && !calm) { const q = d * 0.05 * now.jolt, c = now.clock; cam.position.x += Math.sin(c * 71) * q; cam.position.y += Math.sin(c * 83 + 1) * q; cam.position.z += Math.sin(c * 67 + 2) * q; }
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
  last.uniforms.uRush.value = calm ? 0 : now.rush; bloom.strength = 0.85 + 0.25 * now.rush;
  dimmed = Math.max(now.dark, dimmed * Math.exp(-dt * 4)); last.uniforms.uDim.value = dimmed;
}

/* ---------- each frame ---------- */
/** scene(dt) says what to show and returns the view. quick: how soon things should follow. */
export function paint(dt, scene, quick = 0.35) {
  now.clock += dt; world.uTime.value = now.clock;
  clear(); w.dots.begin(); w.over.begin(); world.uShine.value = 0; now.dust = 0; now.dark = 0;
  const want = scene(dt);
  settle(dt, quick); aim(dt, want);
  w.dots.end(); w.over.end();
  uFoot.value += (now.foot - uFoot.value) * (1 - Math.exp(-dt * 14)); uKnee.value += (now.knee - uKnee.value) * (1 - Math.exp(-dt * 18)); uHip.value = now.hip;
}
export const render = (dt) => comp.render(dt);

/* ---------- hands on it ---------- */
const fingers = new Map(); let gap = 0, moved = 0, tapped = null;
export const onTap = (f) => { tapped = f; };
export let touched = () => {}; export const onTouch = (f) => { touched = f; };
canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; gap = 0; });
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
