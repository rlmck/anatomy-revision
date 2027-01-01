// Everything that is drawn: tissue, fibres, cells, sparks and dust. Dark only. Colours are used as they'll be seen.
import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import FILE from "./file.json";
import { journeyUrl } from "./keep";

export const hex = (c) => { const n = parseInt(c.slice(1), 16); return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export const V = (p) => new T.Vector3(p[0], p[1], p[2]);
/** Random, but the same every time. */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const uView = { value: new T.Vector2(400, 900) };
/** What every shader shares. */
export const world = {
  uTime: { value: 0 },
  uFog: { value: 12 },
  /** The size of the picture in pixels, and the middle of the view on it, 0 to 1. */
  uView,
  uMid: { value: new T.Vector2(0.5, 0.5) },
  uSpark: { value: new T.Vector3(0, 9, 0) },
  uSparkCol: { value: hex("#ff4a2a") },
  /** How far the spark's light reaches, and how strong it is. */
  uReach: { value: 0.01 },
  uShine: { value: 0 },
  /** How far the camera is from the signal. What's much nearer than that is taken away, so it never blocks the view. */
  uClose: { value: 0.1 },
  /** Where the light comes from: over your left shoulder. */
  uKey: { value: new T.Vector3(0, 1, 0) },
  uNoise: { value: (() => { const r = dice(7), t = new T.Data3DTexture(Uint8Array.from({ length: 32768 }, () => r() * 256), 32, 32, 32); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })() },
  /** Different in every frame, from 0 to 1. */
  uTick: { value: 0 },
};
const COMMON = /* glsl */ `
  precision highp float;
  uniform float uTime; uniform float uFog; uniform vec2 uView; uniform vec2 uMid; uniform vec3 uSpark; uniform vec3 uSparkCol; uniform float uReach; uniform float uShine; uniform float uClose; uniform vec3 uKey;
  precision highp sampler3D; uniform sampler3D uNoise; uniform float uTick;
  float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  // Soft random patches, ready made: working them out for every pixel was the slowest part of the picture on a phone.
  float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(uNoise, (i + f + 0.5) / 32.0).r; }
`;
/** For what colours pixels, not what places points. */
const PAINT = /* glsl */ `
  ${COMMON}
  /** The dark behind everything: midnight, with a soft glow behind whatever is in the middle. Things far away fade into it. */
  vec3 backdrop() {
    vec2 q = gl_FragCoord.xy / uView - uMid; q.x *= min(1.0, uView.x / uView.y) * 1.25;
    float r = dot(q, q);
    return vec3(0.0075, 0.0085, 0.0200) + vec3(0.0075, 0.0070, 0.0160) * (0.5 + q.y) + vec3(0.043, 0.037, 0.090) * exp(-r * 8.0) + vec3(0.016, 0.014, 0.040) * exp(-r * 2.2);
  }
  /** Two nearby shades for each pixel in turn, so that soft fades have no steps in them. It's a new pattern every frame, which the eye takes for a smooth fade. */
  float weave() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uTick); }
`;
/** The feet turn about the ankle, and whatever crosses it bends. */
const FOOT = /* glsl */ `
  uniform float uFoot; uniform float uKnee; uniform float uHip;
  #ifndef HIPPED
  #define HIPPED(at) smoothstep(0.88, 0.8, at.y)
  #endif
  vec3 about(vec3 p, vec3 a, float t) { float c = cos(t), s = sin(t); vec3 d = p - a; return a + vec3(d.x, c * d.y - s * d.z, s * d.y + c * d.z); }
  /** The right knee and ankle. at is where the point was to begin with. */
  vec3 footed(vec3 p, float w) { return about(p, vec3(-0.0772, 0.0793, -0.0434), uFoot * w); }
  float kneed(vec3 at) { return at.x < 0.0 ? smoothstep(0.476, 0.424, at.y) : 0.0; }
  vec3 bent(vec3 p, float w, vec3 at) { vec3 q = about(footed(p, w), vec3(-0.0745, 0.4516, -0.0363), uKnee * kneed(at)); return at.x < 0.0 && uHip != 0.0 ? about(q, vec3(-0.083, 0.86, -0.005), uHip * HIPPED(at)) : q; }
`;
export const uFoot = { value: 0 }, uKnee = { value: 0 }, uHip = { value: 0 };
/** Where a point on the right side is once the hip is bent. */
export const seated = ([x, y, z]) => { let k = Math.min(1, Math.max(0, (0.88 - y) / 0.08)); k = k * k * (3 - 2 * k) * uHip.value * (x < 0); const c = Math.cos(k), s = Math.sin(k), dy = y - 0.86, dz = z + 0.005; return [x, 0.86 + c * dy - s * dz, s * dy + c * dz - 0.005]; };

const TISSUE_V = /* glsl */ `
  ${COMMON}
  #ifdef FOOT
  ${FOOT}
  #endif
  in float aFold;
  uniform float uSwell; uniform float uPull; uniform vec4 uAway;
  out vec3 vN; out vec3 vW; out vec3 vE; out float vFold; out vec3 vO;
  void main() {
    vec3 p = position; vec3 n = normal;
    vO = p; vFold = aFold;
    #ifdef MUSCLE
      // A working muscle gets shorter and fatter in the middle.
      float belly = exp(-pow((p.y - 0.28) / 0.07, 2.0));
      p += n * uPull * belly * 0.0045;
    #endif
    #ifdef FOOT
      float w = FOOT;
      vec3 was = p;
      p = bent(p, w, was);
      n = normalize(bent(was + n * 0.001, w, was) - p);
    #endif
    p += n * uSwell;
    if (vO.x < 0.0 || uAway.w < 0.0) p += uAway.xyz; // Below 0, the whole part moves and not just its right half.
    #ifdef NERVE
      // A nerve never gets too thin to see, however far away it is.
      p += n * NERVE * length(cameraPosition - p) / (projectionMatrix[1][1] * 450.0);
    #endif
    vW = p; vN = n;
    vec4 v = viewMatrix * vec4(p, 1.0);
    vE = v.xyz;
    gl_Position = projectionMatrix * v;
  }
`;
const TISSUE_F = /* glsl */ `
  ${PAINT}
  uniform vec3 uCol; uniform vec3 uRim; uniform float uBusy; uniform float uShow; uniform float uGlow; uniform float uClear; uniform float uSide; uniform float uNear; uniform float uKeep; uniform vec4 uSpot; uniform vec3 uDye; uniform vec4 uClip; uniform float uMap; uniform float uPull; uniform float uWet; uniform vec4 uCore; uniform vec4 uAway;
  in vec3 vN; in vec3 vW; in vec3 vE; in float vFold; in vec3 vO;
  out vec4 color;
  void main() {
    float far = length(vE);
    if (dot(vO, uClip.xyz) > uClip.w) discard;
    // With the right half moved off, whatever joined the two is left out.
    float off = uAway.w > 0.0 ? distance(vW, vO) / max(length(uAway.xyz), 1e-5) : 0.0; if (uAway.w > 0.0 && abs(off - 0.5) < 0.47) discard;
    // Fades as you go through it, so nothing pops.
    #ifdef GLASS
      float cut = max(uNear, uClose * 0.9), close = smoothstep(cut * 0.5, cut * 3.0, far);
    #else
      float cut = min(uNear, uClose * uKeep);
      if (far < cut) discard;
    #endif
    vec3 n = normalize(vN);
    vec3 e = normalize(cameraPosition - vW);
    float behind = step(dot(n, e), 0.0);
    n *= 1.0 - 2.0 * behind;
    float fold = smoothstep(0.02, 0.9, vFold);
    // From across the room the folds are too fine to see, and would only make it dark.
    fold = mix(fold, 1.0, 0.45 * smoothstep(0.9, 2.2, far));
    #ifdef SPLIT
      // Slivers of the half that's been taken away, left where it bulged across the middle.
      if ((abs(uClip.x) > 0.5 || uAway.w > 0.0) && !gl_FrontFacing && abs(vO.x) < 0.006) discard;
    #endif
    #ifdef INSIDE
      // The two halves of the brain shade each other where they touch. With one taken away, light gets in.
      float bare = abs(uClip.x) > 0.5 ? 1.0 : smoothstep(0.0, 0.05, length(uAway.xyz));
      if (bare > 0.0) fold = max(fold, bare * 0.9 * smoothstep(0.016, 0.004, abs(vO.x)) * smoothstep(0.1, 0.75, -vN.x * sign(vO.x)));
    #endif
    vec3 toSpark = uSpark - vW;
    float near = uShine * exp(-dot(toSpark, toSpark) / (uReach * uReach));
    // Cells firing under the surface: soft patches of light that come and go and drift about.
    float busy = uBusy > 0.0 ? uBusy * smoothstep(0.64, 0.98, noise(vO * 150.0 + vec3(uTime * 0.31, -uTime * 0.43, uTime * 0.37))) : 0.0;
    float one = uSide == 0.0 ? 1.0 : smoothstep(-0.0004, 0.0004, vW.x * uSide);
    float spot = uSpot.w > 0.0 ? min(1.0, 1.5 * exp(-dot(vO - uSpot.xyz, vO - uSpot.xyz) / (uSpot.w * uSpot.w))) : 1.0;
    float on = uGlow * one * spot;
    float fog = exp(-far * uFog);
    #ifdef GLASS
      // Clear in the middle and bright along the edge. From far away the edge would be too thin to see, so it's widened.
      float facing = clamp(dot(n, e), 0.0, 1.0);
      float wide = clamp(fwidth(facing) * 1.8, 0.0, 1.0);
      float edge = pow(1.0 - facing, mix(3.6, 1.5, wide));
      float glint = pow(max(dot(n, normalize(uKey + e)), 0.0), 70.0);
      #ifdef INSIDE
        // Folds seen through folds turn to scribble, so only the outermost are drawn.
        float lay = mix(1.25, 0.12, behind) * fold * fold * fold * (1.0 - 0.4 * wide);
      #else
        float lay = mix(1.0, 0.42, behind) * mix(0.1, 1.0, fold);
      #endif
      vec3 c = uCol * (uClear + 0.03 * (1.0 - facing)) + uRim * (edge * (0.66 + GLASSY * wide) + glint * 0.2);
      c += uDye * on * (0.24 + 0.8 * edge) * mix(1.0, 0.45, edge * (1.0 - min(1.0, on)));
      #ifdef NERVE
        c = c * mix(1.0, 0.45, min(1.0, on)) + uDye * uDye * on * 0.6;
      #endif
      c += uSparkCol * near * (0.05 + 0.34 * edge) + vec3(1.0, 0.66, 0.42) * busy * 0.3;
      color = vec4(c * lay * fog * close * uShow, 0.0);
    #else
      // The lamp is close by rather than at the sun's distance, so that even a flat face isn't all one shade.
      vec3 sun = normalize(uKey - 0.85 * (vec3(vE.xy, 0.0) / far) * mat3(viewMatrix));
      // Fine unevenness of a wet surface, always about the same size on the screen, so it never glitters.
      float size = log2(110.0 / far), step2 = floor(size), bump; vec3 at = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * vO; bump = mix(noise(at * exp2(step2)), noise(at * exp2(step2 + 1.0)), size - step2);
      vec3 nv = mat3(viewMatrix) * n, dx = dFdx(vE), dy = dFdy(vE), r1 = cross(dy, nv), r2 = cross(nv, dx); float det = dot(dx, r1);
      vec3 tilt = (abs(det) * nv - sign(det) * (dFdx(bump) * r1 + dFdy(bump) * r2) * far * 0.0009 * uWet);
      vec3 m = normalize(tilt * mat3(viewMatrix));
      float facing = clamp(dot(n, e), 0.0, 1.0), turned = 1.0 - clamp(dot(m, e), 0.0, 1.0);

      #ifdef CELL
        vec3 base = mix(uCol, uDye, clamp(on * 0.42, 0.0, 0.75));
      #else
        vec3 base = mix(uCol, uDye, clamp(on * 1.15, 0.0, 0.94));
      #endif
      // On a ride, what's right beside you is kept dark, so that the signal and the way ahead stand out.
      #ifdef ALWAYS
        float beside = 1.0;
      #else
        float beside = smoothstep(0.9, 3.0, far / uClose);
      #endif
      if (uMap > 0.0) {
        // Roughly which artery feeds where: along the middle and over the top, the back and underneath, and the side.
        float mid = smoothstep(0.017, 0.011, abs(vO.x)) * smoothstep(-0.082, -0.072, vO.z) + smoothstep(0.024, 0.016, abs(vO.x)) * smoothstep(1.672, 1.682, vO.y) * smoothstep(-0.082, -0.072, vO.z);
        float hind = max(smoothstep(-0.064, -0.076, vO.z), smoothstep(1.609, 1.6, vO.y) * smoothstep(0.012, 0.0, vO.z));
        vec3 a = mix(vec3(0.95, 0.36, 0.25), vec3(0.98, 0.72, 0.24), clamp(mid, 0.0, 1.0) * (1.0 - hind)); a = mix(a, vec3(0.34, 0.56, 0.98), hind);
        base = mix(base, a, uMap * 0.88);
      }
      // Deep in a fold it's darker and redder, as it is with blood under it.
      base *= mix(vec3(0.55, 0.2, 0.25), vec3(1.0), fold) * (0.94 + 0.12 * bump);
      #ifdef INSIDE
        // Where the folded outer layer has been cut open, its pale inside shows.
        if (!gl_FrontFacing) { base = mix(INSIDE * 1.1, uDye, clamp(on, 0.0, 0.9)); fold = 0.8; if (abs(uClip.x) > 0.5) { n = m = normalize(vec3(uClip.x, 0.0, 0.0) + e); turned = 0.0; base *= mix(1.5, 0.6, smoothstep(0.001, 0.03, abs(vO.x))); } }
      #endif
      #ifdef FINE
        // Cut across, it's the ends of many fine fibres packed together.
        vec2 f1 = vO.xz * FINE; f1.x += 0.5 * mod(floor(f1.y), 2.0); vec2 f2 = fract(f1) - 0.5; float f3 = hash(vec3(floor(f1), 3.0)), f4 = clamp(1.6 - fwidth(f1.x) * 3.0, 0.0, 1.0) * smoothstep(0.6, 0.9, abs(vN.y));
        base *= 1.0 + f4 * (0.2 * smoothstep(0.52, 0.1, length(f2 + 0.55 * vec2(f3 - 0.5, fract(f3 * 7.0) - 0.5))) * (0.3 + 1.2 * fract(f3 * 13.0)) - 0.08);
      #endif
      // Light goes a little way into it, red furthest, so the turn into shadow is soft and warm.
      vec3 wrap = mix(vec3(0.3), vec3(0.72, 0.4, 0.34), uWet);
      vec3 lit = clamp((dot(mix(n, m, 0.6), sun) + wrap) / (1.0 + wrap), 0.0, 1.0); lit *= lit;
      float shade = mix(0.1, 1.0, fold);
      vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 c = base * (lit * 1.15 * shade + vec3(0.098, 0.088, 0.112) * (0.75 + 0.45 * dot(n, up)) * mix(0.35, 1.0, fold));
      // Wet: a broad sheen and a small sharp highlight.
      float half2 = max(dot(m, normalize(sun + e)), 0.0);
      c += (pow(half2, 16.0) * 0.1 + pow(half2, 110.0) * 0.3 * uWet) * shade * mix(vec3(1.0, 0.95, 0.92), uDye, 0.35 * clamp(on, 0.0, 1.0));
      // A cool light from behind picks the edge out of the dark.
      vec3 back = normalize(vec3(0.8, 0.28, -0.53) * mat3(viewMatrix));
      float thin = turned * turned * turned;
      #ifdef SINK
        thin *= 0.15;
      #endif
      c += vec3(0.36, 0.5, 1.0) * thin * smoothstep(-0.15, 0.75, dot(m, back)) * RIM * shade * beside;
      c += uRim * base * thin * 0.5 * shade;
      // However the light falls, something pale never burns out.
      float top = max(c.r, max(c.g, c.b)); c *= top > 0.62 ? (0.62 + 0.2 * (1.0 - exp((0.62 - top) / 0.2))) / top : 1.0;
      // Lit from within.
      #ifdef NERVE
        c += uDye * on * 0.9;
      #else
        c += uDye * (1.0 - 0.4 * min(uDye.r, min(uDye.g, uDye.b))) * ((uSpot.w > 0.0 ? 0.42 : 0.26) * on + 0.45 * max(0.0, on - 0.9)) * mix(0.4, 1.0, fold) * (0.7 + 0.5 * turned);
      #endif
      #ifdef INSIDE
        if (!gl_FrontFacing) c += uDye * on * 0.3;
      #endif
      #ifdef CELL
        // You can see a little way into a cell, to its nucleus, with a smaller, denser spot inside that.
        vec3 away = cameraPosition - uCore.xyz; float along = dot(away, e);
        float core = sqrt(max(0.0, dot(away, away) - along * along)) / uCore.w, here = smoothstep(3.6, 2.4, length(vO - uCore.xyz) / uCore.w) * smoothstep(0.1, 0.6, facing);
        c += uRim * uCol * (0.1 + 0.5 * turned * turned);
        c = mix(c, c * 0.72 + uRim * vec3(0.30, 0.30, 0.32), here * smoothstep(1.05, 0.7, core) * 0.8);
        c += uRim * here * (exp(-pow((core - 0.9) / 0.1, 2.0)) * 0.07 + smoothstep(0.34, 0.12, core) * 0.3);
      #endif
      c *= mix(0.4, 1.0, beside);
      float lamp = near * (0.3 + 0.7 * max(dot(m, normalize(toSpark)), 0.0));
      c += uSparkCol * lamp * (0.16 + 0.8 * base) + vec3(1.0, 0.62, 0.4) * busy * 0.26 * mix(0.25, 1.0, fold);
      #ifdef MUSCLE
        // Fibres along it, which light up as it's told to pull.
        float grain = noise(vec3(vO.x * 900.0, vO.y * 60.0, vO.z * 900.0));
        c *= 0.62 + 0.62 * grain;
        c += vec3(1.0, 0.4, 0.14) * uPull * (0.14 + 0.5 * pow(grain, 3.0)) * (0.7 + 0.3 * sin(vO.y * 220.0 + uTime * 26.0));
      #endif
      c = mix(backdrop(), c, fog);
      #ifdef SINK
        // The slice of cord goes down into the dark.
        c = mix(backdrop(), c, smoothstep(SINK - 0.0115, SINK - 0.0008, vO.y));
      #endif
      // Comes and goes as a smooth fade, by covering part of each pixel.
      float cover = uShow * smoothstep(1.0, EASY, far / cut) * (off > 0.5 ? 1.0 - uAway.w : 1.0) * (uAway.w < 0.0 ? 1.0 + uAway.w : 1.0);
      cover = cover > 0.995 ? 1.0 : clamp(cover + (weave() - 0.5) * min(0.25, 2.0 * cover), 0.0, 1.0);
      if (cover < 0.06) discard;
      color = vec4(c, cover);
    #endif
  }
`;
/** @param o {glass, muscle, nerve: how much it is thickened from afar, wet: 0 to 1, core: [x, y, z, size] of a nucleus, foot: glsl for how much a point turns with the foot} */
export function tissue(col, rim, o = {}) {
  const defines = { EASY: o.core ? "1.90" : "1.15", GLASSY: (o.crisp ?? 0).toFixed(2), RIM: o.muscle ? "0.22" : "0.80" };
  if (o.always || o.core) defines.ALWAYS = "";
  if (o.glass) defines.GLASS = ""; if (o.hip) defines["HIPPED(at)"] = o.hip;
  if (o.muscle) defines.MUSCLE = ""; if (o.nerve) defines.NERVE = o.nerve.toFixed(2); if (o.core) defines.CELL = ""; if (o.split) defines.SPLIT = ""; if (o.fine) defines.FINE = o.fine.toFixed(1); if (o.sink) defines.SINK = o.sink.toFixed(5); if (o.inside) { const v = hex(o.inside); defines.INSIDE = `vec3(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`; }
  if (o.foot) defines.FOOT = o.foot;
  return new T.ShaderMaterial({
    glslVersion: T.GLSL3, defines,
    uniforms: { ...world, uFoot, uKnee, uHip, uDye: { value: hex(o.dye ?? rim) }, uClip: { value: new T.Vector4(0, 0, 0, 9) }, uMap: { value: 0 }, uCol: { value: hex(col) }, uRim: { value: hex(rim) }, uBusy: { value: o.busy ?? 0 }, uShow: { value: 1 }, uGlow: { value: 0 }, uClear: { value: o.clear ?? 0.05 }, uSide: { value: o.side ?? 0 }, uNear: { value: o.near ?? 0.004 }, uKeep: { value: 1.35 }, uSpot: { value: new T.Vector4(0, 0, 0, 0) }, uAway: { value: new T.Vector4(0, 0, 0, 0) }, uSwell: { value: 0 }, uPull: { value: 0 }, uWet: { value: o.wet ?? 1 }, uCore: { value: new T.Vector4(...(o.core ?? [0, 0, 0, 1])) } },
    vertexShader: TISSUE_V, fragmentShader: TISSUE_F, side: T.DoubleSide, alphaToCoverage: !o.glass,
    ...(o.glass && { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, depthWrite: false }),
  });
}

/** Unpacks the file of parts. */
export async function load(tell) {
  await MeshoptDecoder.ready;
  const res = await fetch(journeyUrl);
  if (!res.ok) throw new Error(`The 3D body didn't load (${res.status}).`);
  let buf;
  if (res.body) {
    const bits = []; let got = 0;
    for (const r = res.body.getReader(); ; ) { const { done, value } = await r.read(); if (done) break; bits.push(value); tell(Math.min(1, (got += value.length) / FILE.bytes)); }
    buf = new Uint8Array(got); let at = 0; for (const b of bits) { buf.set(b, at); at += b.length; }
  } else buf = new Uint8Array(await res.arrayBuffer());
  const n = new DataView(buf.buffer).getUint32(0, true);
  const parts = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n)));
  let at = 4 + n;
  const out = {};
  for (const p of parts) {
    const raw = new Uint8Array(p.v * 12), idx = new Uint32Array(p.i);
    MeshoptDecoder.decodeVertexBuffer(raw, p.v, 12, buf.subarray(at, (at += p.bytes[0])));
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), p.i, 4, buf.subarray(at, (at += p.bytes[1])));
    const u = new Uint16Array(raw.buffer), i8 = new Int8Array(raw.buffer);
    const folded = /motor|sensory|frontal|parietal|temporal|occipital|cerebellum/.test(p.name);
    const [pos, nor, fold] = [new Float32Array(p.v * 3), new Float32Array(p.v * 3), new Float32Array(p.v)];
    for (let i = 0; i < p.v; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + (u[i * 6 + k] / 65535) * p.size; nor[i * 3 + k] = i8[i * 12 + 8 + k] / 127; } fold[i] = folded ? raw[i * 12 + 11] / 255 : 1; }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("aFold", new T.BufferAttribute(fold, 1));
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    out[p.name] = g;
  }
  return out;
}

/* ---------- many thin fibres at once ---------- */
const FIBRE_V = /* glsl */ `
  ${COMMON}
  ${FOOT}
  in vec3 aDir; in float aS; in float aEdge; in float aSeed; in float aWide; in float aEnd; in vec3 aCol;
  uniform float uLeast;
  out float vS; out float vEdge; out float vSeed; out vec3 vW; out float vFar; out float vEnd; out float vThin; out vec3 vCol;
  void main() {
    float turn = position.x < 0.0 ? smoothstep(0.1, 0.07, position.y) : 0.0;
    vec3 p = bent(position, turn, position);
    vec4 v = viewMatrix * vec4(p, 1.0);
    // Which way it runs turns with the joint too, or it would lie edge-on and vanish.
    vec3 d = mat3(viewMatrix) * (bent(position + aDir * 0.002, turn, position) - p);
    vec3 out2 = normalize(cross(d, normalize(-v.xyz)) + 1e-6);
    float wide = aWide;
    // Never thinner than a pixel or so. It gets fainter instead.
    float px = 2.0 * -v.z / (projectionMatrix[1][1] * uView.y);
    float w = max(wide, px * uLeast);
    vThin = wide / w;
    v.xyz += out2 * aEdge * w;
    vS = aS; vEdge = aEdge; vSeed = aSeed; vW = p; vFar = length(v.xyz); vEnd = aEnd; vCol = aCol;
    gl_Position = projectionMatrix * v;
  }
`;
const FIBRE_F = /* glsl */ `
  ${COMMON}
  uniform float uShow; uniform float uBase; uniform float uSpeed; uniform float uGap; uniform float uLong; uniform float uFire; uniform float uNear; uniform float uGone; uniform float uTill;
  in float vS; in float vEdge; in float vSeed; in vec3 vW; in float vFar; in float vEnd; in float vThin; in vec3 vCol;
  out vec4 color;
  void main() {
    float across = 1.0 - vEdge * vEdge;
    float body = pow(max(across, 0.0), 2.0);
    float core = pow(max(across, 0.0), 6.0);
    // Signals one after another, each with a tail behind it. A gap is left out now and then, so it isn't regular.
    float run = (uTime * uSpeed - vS) / uGap + vSeed * 31.0;
    float k = floor(run), f = fract(run);
    float there = step(hash(vec3(k, vSeed * 97.0, 5.0)), uFire);
    float d = (1.0 - f) * uGap / uLong;
    float front = f * uGap / uLong;
    float pulse = there * (exp(-front * 3.2) * smoothstep(0.0, 0.12, front) + exp(-d * 26.0) * 0.0);
    float alive = 1.0 - smoothstep(uGone - 0.002, uGone + 0.002, vS);
    pulse *= alive;
    vec3 c = mix(vec3(0.4, 0.42, 0.5), vCol, alive) * uBase * mix(0.5, 1.0, alive) * (0.75 * body + 0.55 * core) + vCol * pulse * (0.9 * body) + mix(vCol, vec3(1.0, 0.95, 0.88), 0.45) * pulse * pow(max(1.0 - front * 1.6, 0.0), 2.0) * core * 1.5;
    vec3 q = uSpark - vW;
    c += uSparkCol * uShine * exp(-dot(q, q) / (uReach * uReach * 0.3)) * body * 0.14;
    color = vec4(c * uShow * vThin * vEnd * exp(-vFar * uFog) * smoothstep(0.35, 1.0, vFar / max(uNear, uClose * 0.95)) * (1.0 - smoothstep(uTill - 0.005, uTill, vS)), 0.0);
  }
`;
/** list: [{pts:[[x,y,z]…], at?:[…], wide, col, seed, fade?: metres faded at each end}] */
export function fibres(list, o = {}) {
  let n = 0, m = 0;
  for (const f of list) { n += f.pts.length * 2; m += (f.pts.length - 1) * 6; }
  const A = { position: 3, aDir: 3, aS: 1, aEdge: 1, aSeed: 1, aWide: 1, aEnd: 1, aCol: 3 };
  const a = Object.fromEntries(Object.entries(A).map(([k, w]) => [k, new Float32Array(n * w)]));
  const ix = new Uint32Array(m);
  let v = 0, q = 0;
  for (const f of list) {
    const { pts } = f, N = pts.length;
    let s = 0;
    const at = f.at ?? pts.map((p, i) => (i ? (s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2])) : 0));
    const col = typeof f.col === "string" ? hex(f.col) : f.col;
    const len = Math.abs(at[N - 1] - at[0]);
    pts.forEach((p, i) => {
      const [b, c] = [pts[Math.max(0, i - 1)], pts[Math.min(N - 1, i + 1)]];
      const d = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], l = Math.hypot(...d) || 1;
      const from = Math.abs(at[i] - at[0]);
      const fade = f.fade ? Math.min(1, from / f.fade, (len - from) / f.fade) : f.tail ? Math.min(1, (len - from) / f.tail) : 1;
      for (const e of [-1, 1]) {
        a.position.set(p, v * 3); a.aDir.set([d[0] / l, d[1] / l, d[2] / l], v * 3);
        a.aS[v] = at[i]; a.aEdge[v] = e; a.aSeed[v] = f.seed ?? 0; a.aWide[v] = (typeof f.wide === "function" ? f.wide(i / (N - 1), at[i]) : f.wide); a.aEnd[v] = Math.max(0, fade);
        a.aCol.set([col.x, col.y, col.z], v * 3);
        v++;
      }
      if (i < N - 1) { const k = v - 2; ix.set([k, k + 1, k + 2, k + 2, k + 1, k + 3], q); q += 6; }
    });
  }
  const g = new T.BufferGeometry();
  for (const [k, w] of Object.entries(A)) g.setAttribute(k, new T.BufferAttribute(a[k], w));
  g.setIndex(new T.BufferAttribute(ix, 1));
  const mat = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: { ...world, uFoot, uKnee, uHip, uGone: { value: 99 }, uTill: { value: 99 }, uShow: { value: 1 }, uBase: { value: o.base ?? 0.12 }, uSpeed: { value: o.speed ?? 0.03 }, uGap: { value: o.gap ?? 0.04 }, uLong: { value: o.long ?? 0.008 }, uFire: { value: o.fire ?? 0.5 }, uLeast: { value: o.least ?? 0.9 }, uNear: { value: o.near ?? 0.003 } },
    vertexShader: FIBRE_V, fragmentShader: FIBRE_F, side: T.DoubleSide,
    transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, depthWrite: false,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

/* ---------- tubes: your own fibre, and the arms of cells ---------- */
/** list: [{pts, r: (k 0..1, s) => radius, at?}] joined into one shape. aS is how far along each point is. */
export function tubes(list, sides = 10) {
  const [pos, nor, ss, ix, rr] = [[], [], [], [], []];
  const [d, x, y] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (const f of list) {
    const { pts } = f, N = pts.length, base = pos.length / 3;
    let s = f.from ?? 0;
    x.set(0.31, 0.22, 0.92);
    pts.forEach((p, i) => {
      if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      const [b, c] = [pts[Math.max(0, i - 1)], pts[Math.min(N - 1, i + 1)]];
      d.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]).normalize();
      x.addScaledVector(d, -x.dot(d)).normalize(); y.crossVectors(d, x);
      const at = f.at ? f.at[i] : s, r = f.r(i / (N - 1), at);
      // Where it narrows, the surface faces along it a little.
      const [i0, i1] = [Math.max(0, i - 1), Math.min(N - 1, i + 1)], run = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) || 1, step = run / (i1 - i0), rOf = (j) => f.r(j / (N - 1), f.at ? f.at[j] : at + (j - i) * step), lean = Math.max(-1.6, Math.min(1.6, (rOf(i1) - rOf(i0)) / run)), by = Math.hypot(1, lean);
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * Math.PI * 2, [cx, sx] = [Math.cos(t), Math.sin(t)];
        const n = [x.x * cx + y.x * sx, x.y * cx + y.y * sx, x.z * cx + y.z * sx];
        pos.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r); nor.push((n[0] - d.x * lean) / by, (n[1] - d.y * lean) / by, (n[2] - d.z * lean) / by); ss.push(at); rr.push(r);
        if (i < N - 1) { const [a, e] = [base + i * sides + k, base + i * sides + ((k + 1) % sides)]; ix.push(a, a + sides, e, e, a + sides, e + sides); }
      }
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aS", new T.Float32BufferAttribute(ss, 1)); g.setAttribute("aR", new T.Float32BufferAttribute(rr, 1));
  g.setIndex(ix);
  return g;
}
const WIRE_V = /* glsl */ `
  ${COMMON}
  ${FOOT}
  in float aS; in float aR;
  uniform float uAt; uniform float uLong; uniform float uGapS; uniform float uWrap;
  out vec3 vN; out vec3 vW; out float vS; out float vFar; out float vGap;
  void main() {
    // Wrapped in fat, with a bare gap between one wrapping and the next.
    float f = abs(fract(aS / uGapS + 0.5) - 0.5) * uGapS;
    float neck = uGapS * 0.055;
    vGap = 1.0 - smoothstep(neck * 0.6, neck * 1.5, f);
    float k = mix(1.0, mix(1.0, 0.5, vGap), uWrap) * mix(1.0, 0.94 + 0.06 * cos((fract(aS / uGapS) - 0.5) * 6.28), uWrap);
    float w = smoothstep(0.1, 0.07, position.y);
    vec3 p = bent(position - normal * aR * (1.0 - k), w, position);
    vN = normal; vW = p; vS = aS;
    vec4 v = viewMatrix * vec4(p, 1.0);
    vFar = length(v.xyz);
    gl_Position = projectionMatrix * v;
  }
`;
const WIRE_F = /* glsl */ `
  ${PAINT}
  uniform vec3 uCol; uniform vec3 uDye; uniform float uAt; uniform float uLong; uniform float uShow; uniform float uWrap; uniform float uNear; uniform float uLit; uniform float uTill;
  in vec3 vN; in vec3 vW; in float vS; in float vFar; in float vGap;
  out vec4 color;
  void main() {
    if (vFar < min(uNear, uClose * 0.5)) discard; if (vS > uTill) discard;
    vec3 n = normalize(vN); vec3 e = normalize(cameraPosition - vW);
    float facing = clamp(dot(n, e), 0.0, 1.0), turned = 1.0 - facing;
    vec3 base = mix(uDye * 0.85, uCol, uWrap * (1.0 - vGap));
    vec3 wrap = vec3(0.72, 0.5, 0.42), lit = clamp((dot(n, uKey) + wrap) / (1.0 + wrap), 0.0, 1.0); lit *= lit;
    vec3 c = base * (lit * 0.95 + vec3(0.13, 0.11, 0.11));
    float half2 = max(dot(n, normalize(uKey + e)), 0.0);
    c += pow(half2, 14.0) * 0.07 + pow(half2, 90.0) * 0.28;
    vec3 back = normalize(vec3(0.8, 0.28, -0.53) * mat3(viewMatrix));
    c += vec3(0.36, 0.5, 1.0) * turned * turned * turned * smoothstep(-0.15, 0.75, dot(n, back)) * 0.7 + base * turned * turned * 0.16;
    float d = (uAt - vS) / uLong;
    // Where the signal has been stays warm for a moment.
    float tail = d > 0.0 ? exp(-d * 1.1) : exp(d * 14.0);
    c = mix(c, uDye * (0.35 + 0.65 * facing), tail * 0.72);
    c += mix(uDye, vec3(1.0, 0.9, 0.75), 0.35) * tail * vGap * 1.1;
    c += mix(uDye, vec3(1.0, 0.95, 0.85), 0.4) * exp(-d * d * 60.0) * facing * 0.9;
    c += uDye * uLit * (0.35 + 0.5 * facing);
    // Darker as it passes under you, so that it leads the eye forward.
    c *= mix(0.3, 1.0, smoothstep(0.25, 1.05, vFar / uClose));
    c = mix(backdrop(), c, exp(-vFar * uFog));
    float cover = uShow > 0.995 ? 1.0 : clamp(uShow + (weave() - 0.5) * min(0.25, 2.0 * uShow), 0.0, 1.0);
    if (cover < 0.06) discard;
    color = vec4(c, cover);
  }
`;
export function wire(g, dye, o = {}) {
  const mat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...world, uFoot, uKnee, uHip, uCol: { value: hex(o.col ?? "#f4dcc0") }, uDye: { value: hex(dye) }, uAt: { value: -9 }, uLong: { value: o.long ?? 0.006 }, uGapS: { value: o.gap ?? 0.004 }, uWrap: { value: o.wrap ?? 1 }, uShow: { value: 1 }, uNear: { value: o.near ?? 0.002 }, uLit: { value: 0 }, uTill: { value: 99 } }, vertexShader: WIRE_V, fragmentShader: WIRE_F, side: T.BackSide, alphaToCoverage: true });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  return mesh;
}

/* ---------- soft round lights ---------- */
const DOT_V = /* glsl */ `
  ${COMMON}
  in vec4 aDot; in vec4 aCol;
  out vec2 vP; out vec4 vCol; out float vFar;
  void main() {
    vP = position.xy * 2.0; vCol = aCol;
    vec4 v = viewMatrix * vec4(aDot.xyz, 1.0);
    vFar = length(v.xyz);
    v.xy += position.xy * 2.0 * aDot.w;
    gl_Position = projectionMatrix * v;
  }
`;
const DOT_F = /* glsl */ `
  ${COMMON}
  in vec2 vP; in vec4 vCol; in float vFar; uniform float uNear;
  out vec4 color;
  void main() {
    float r = length(vP); if (r > 1.0) discard;
    // A small bright heart in a soft halo that keeps its colour.
    float heart = exp(-r * r * 60.0), soft = pow(1.0 - r, 3.0) * 0.6 + heart * 2.6;
    vec3 c = mix(vCol.rgb, vec3(1.0, 0.95, 0.86), heart * 0.66);
    color = vec4(c * soft * vCol.a * exp(-vFar * uFog * 0.7) * smoothstep(uNear * 0.3, uNear, vFar), 0.0);
  }
`;
/** Up to `most` lights. Set them each frame with put(i, p, r, colour, strength). */
export class Dots {
  constructor(most, over = false) {
    const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry();
    g.setIndex(q.index); g.setAttribute("position", q.getAttribute("position"));
    this.dot = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4); this.col = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4);
    g.setAttribute("aDot", this.dot); g.setAttribute("aCol", this.col);
    this.most = most; this.n = 0; this.g = g;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...world, uNear: { value: 0.0015 } }, vertexShader: DOT_V, fragmentShader: DOT_F, transparent: true, depthWrite: false, depthTest: !over, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  begin() { this.n = 0; }
  add(x, y, z, r, c, a) { if (this.n >= this.most || a <= 0.003) return; const i = this.n++ * 4; this.dot.array.set([x, y, z, r], i); this.col.array.set([c.x, c.y, c.z, a], i); }
  end() { this.g.instanceCount = this.n; this.dot.needsUpdate = this.col.needsUpdate = true; this.mesh.visible = this.n > 0; }
}

/* ---------- specks that show how fast you're going ---------- */
export function dust(n = 420) {
  const r = dice(4), p = new Float32Array(n * 6), e = new Float32Array(n * 2), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const q = [r(), r(), r()], k = r(); p.set([...q, ...q], i * 6); e.set([0, 1], i * 2); s.set([k, k], i * 2); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("aE", new T.BufferAttribute(e, 1)); g.setAttribute("aK", new T.BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({
    glslVersion: T.GLSL3, uniforms: { ...world, uBox: { value: 0.04 }, uGo: { value: new T.Vector3() }, uShow: { value: 0.5 } },
    vertexShader: `${COMMON} in float aE; in float aK; uniform float uBox; uniform vec3 uGo; out float vA;
      void main() { vec3 p = position * uBox + vec3(sin(uTime * 0.3 + aK * 40.0), cos(uTime * 0.23 + aK * 70.0), sin(uTime * 0.2 + aK * 20.0)) * uBox * 0.01;
        vec3 c = cameraPosition; p = mod(p - c, uBox) - uBox * 0.5; float far = length(p) / (uBox * 0.5);
        p += c - uGo * aE * (0.6 + aK) - normalize(uGo + 1e-7) * aE * uBox * 0.0012;
        vA = (0.25 + 0.75 * aK) * smoothstep(1.0, 0.55, far) * smoothstep(0.03, 0.14, far) * (1.0 - 0.75 * aE);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `precision highp float; uniform float uShow; in float vA; out vec4 color; void main() { color = vec4(vec3(0.66, 0.74, 1.0) * vA * uShow, 0.0); }`,
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  });
  const mesh = new T.LineSegments(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  return mesh;
}

/* ---------- the dark behind everything ---------- */
export function backdrop() {
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: world, vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `${PAINT} out vec4 color; void main() { color = vec4(backdrop(), 1.0); }`, depthTest: false, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = -9;
  // The glow stays behind the middle of the view, even when the view is moved over to leave room for words.
  m.onBeforeRender = (_, __, cam) => { const p = cam.projectionMatrix.elements; world.uMid.value.set(0.5 - p[8] / 2, 0.5 - p[9] / 2); };
  return m;
}
export { COMMON, PAINT, FOOT };
