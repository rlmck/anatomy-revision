import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DataTexture, FrontSide, GLSL3, Group, Matrix4, Mesh, NearestFilter, PerspectiveCamera, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget, DoubleSide } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { between, lean, MOVES, type Move, type MoveName, mixPose, type Pose, RIGS, RIG, rigs, ROW, shoulders, SPINE } from "./moves";
import { GRIPS } from "./anatomy";
import { type Beats, beatsOf, type Course, furthest, glide, timeFor } from "./beats";
import { MOST_POINTS } from "./joints";
import hand from "./hand.json";
import { drawn, type Kind, type Pack, packUrl, type Structure, structures } from "./structures";

/** Where the camera is: turned round the body, tipped up or down, looking at a point, with a circle of this radius in view. */
export interface View {
  at: [x: number, y: number, z: number];
  r: number;
  az: number;
  el: number;
  /** How much of the circle's width matters. A standing body is tall and narrow, so it can fill the height of a phone. */
  wide?: number;
}
/** How a structure is drawn. solid 0 to 1, ghost is a glassy outline, glow picks it out, faint pushes it back. */
export interface Look {
  solid: number;
  ghost?: number;
  glow?: number;
  faint?: number;
  /** Coloured in, for a bone or ligament that would look like all the others. */
  tint?: boolean;
}
export type Role = 0 | 1 | 2;
/** Space the panels cover, so the picture is centred in what's left. */
export interface Pad {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export interface Spot {
  id: string;
  /** Pixels from the top left of the canvas. */
  x: number;
  y: number;
  /** Share of the picture it covers. */
  size: number;
}

const KINDS: Kind[] = ["bone", "muscle", "tendon", "cartilage", "ligament", "nerve", "artery", "vein", "lung", "airway", "valve", "skin", "nail", "pulley", "sheath"];
const FOV = 24;
const rad = Math.PI / 180;

const LIGHT: Record<Kind, [string, string]> = {
  bone: ["#f1e6cb", "#8f7550"], muscle: ["#d2533c", "#64150f"], tendon: ["#f3ece0", "#9c8871"], cartilage: ["#cfe0e4", "#5f7f8b"], ligament: ["#f0e8d8", "#98836a"],
  nerve: ["#f2c437", "#8a5a08"], artery: ["#d23a2a", "#5f0d0b"], vein: ["#4b86c9", "#152f5e"], lung: ["#e6a3a2", "#7d3238"], airway: ["#f1e2b8", "#8d7440"], valve: ["#f6ecd4", "#9d8458"],
  skin: ["#e9b99b", "#8a4c37"], nail: ["#f6d9ca", "#a9705f"], pulley: ["#4fb0a2", "#17514b"], sheath: ["#a9c6d8", "#46697d"],
};
/** The brain is one tissue, but its lobes are easier to learn in colours of their own. */
const BRAIN: [test: RegExp, light: string, shade: string][] = [
  [/frontal-lobe|motor-cortex/, "#efcf8f", "#8f5f1f"],
  [/parietal-lobe|somatosensory/, "#b9cf9f", "#4f6a3a"],
  [/temporal-lobe/, "#e9ab8c", "#8b442a"],
  [/occipital-lobe/, "#a5bfd8", "#3f5a7c"],
  [/cerebellum/, "#d8b7c4", "#74485a"],
  [/insula|limbic|corpus-callosum|midbrain|pons|medulla|thalamus|basal|hippo|amyg|spinal-cord|pituitary|optic/, "#ecdcc0", "#86643f"],
  [/ventricles/, "#8fc3d6", "#2f6478"],
];
const ORDER: Pack[] = ["body", "nerves", "vessels", "heart", "lungs", "brain", "hand"];
/** How the flexor tendons are drawn: rings along each, sides round it, and half its thickness in metres. */
const ROPE = { rings: 110, sides: 8, thick: 0.0017 };
const COLOURS = KINDS.length + BRAIN.length;
/** Most named parts that can be coloured at once, and most shapes to mark them out with. */
export const MOST_PARTS = 24;
export const MOST_SHAPES = 32;
/** In the table of pieces, in place of a part's number: painted by the shapes marked `other`, by the rest of the shapes, or not painted. */
const [BY_OTHER, BY_SHAPE, UNPAINTED] = [253, 254, 255];

/** A stretch of bone that belongs to a named part: everything within r metres of the line from a to b that no other shape is nearer to, for its size. */
export interface Shape {
  part: number;
  a: readonly [x: number, y: number, z: number];
  b?: readonly [x: number, y: number, z: number];
  r: number;
  /** A small feature that lies on top of the wider areas round it. */
  over?: boolean;
  /** For a second bone, when parts of two are coloured at once, so that neither runs on into the other. */
  other?: boolean;
  /** Only the side of a thin bone that faces this way. */
  facing?: readonly [x: number, y: number, z: number];
}
/** Named parts to colour in. */
export interface Paint {
  /** For each part, the CSS colour it takes. With none it keeps the colour of what it's part of, but can still be found and tapped. */
  colours: readonly (string | null)[];
  /** The part that a piece of the model is. "shapes" if the shapes say which, "others" if those marked `other` do, and null for none. */
  of: (id: string, nth: number, pack: Pack) => number | "shapes" | "others" | null;
  shapes: readonly Shape[];
  /** Pieces to turn to glass, so that what's left can be seen from all round. */
  glass?: (id: string, nth: number, pack: Pack) => boolean;
}

const COMMON = /* glsl */ `
  uniform sampler2D uState;
  uniform sampler2D uTable;
  uniform mat4 uRig[${RIGS}];
  uniform vec3 uSpine;
  uniform mat4 uShoulders;
  uniform float uSide;
  uniform float uPairs;
  uniform float uHalf;
  uniform float uBoth;
  uniform float uFat;
  uniform vec4 uJoints[${MOST_POINTS}];
  uniform int uJointCount;
  uniform vec3 uLo;
  uniform float uSize;
  in vec4 aPos;
  in vec4 aAtt;
  vec3 unfold(vec2 e) {
    vec2 f = e * 2.0 - 1.0;
    vec3 n = vec3(f, 1.0 - abs(f.x) - abs(f.y));
    if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
    return normalize(n);
  }
  vec2 curve(float angle, float s, float off, float rest) {
    float k = angle / ${SPINE.length.toFixed(3)};
    float a = k * s;
    vec2 c = abs(k) < 1e-4 ? vec2(0.0, s) : vec2((1.0 - cos(a)) / k, sin(a) / k);
    return c + vec2(off * cos(a) + rest * sin(a), -off * sin(a) + rest * cos(a));
  }
  void bendSpine(inout vec3 p, inout vec3 n) {
    float s = clamp(p.y - ${SPINE.base.toFixed(3)}, 0.0, ${SPINE.length.toFixed(3)});
    float rest = p.y - ${SPINE.base.toFixed(3)} - s;
    if (s <= 0.0 || dot(abs(uSpine), vec3(1.0)) < 1e-4) return;
    float t = uSpine.y * s / ${SPINE.length.toFixed(3)};
    mat2 turn = mat2(cos(t), -sin(t), sin(t), cos(t));
    vec2 q = turn * vec2(p.x, p.z - (${SPINE.z.toFixed(3)}));
    n.xz = turn * n.xz;
    float a = (abs(uSpine.z) > 0.0 ? -uSpine.z : uSpine.x) * s / ${SPINE.length.toFixed(3)};
    mat2 tip = mat2(cos(a), -sin(a), sin(a), cos(a));
    if (abs(uSpine.z) > 0.0) { vec2 c = curve(-uSpine.z, s, q.x, rest); p = vec3(c.x, ${SPINE.base.toFixed(3)} + c.y, ${SPINE.z.toFixed(3)} + q.y); n.xy = tip * n.xy; }
    else { vec2 c = curve(uSpine.x, s, q.y, rest); p = vec3(q.x, ${SPINE.base.toFixed(3)} + c.y, ${SPINE.z.toFixed(3)} + c.x); n.zy = tip * n.zy; }
  }
`;
const VERTEX = /* glsl */ `
  ${COMMON}
  uniform float uGhosts;
  out vec3 vN;
  out vec3 vP;
  out vec2 vAt;
  flat out vec4 vState;
  flat out ivec3 vTable;
  flat out int vPart;
  out vec3 vRest;
  out vec3 vRestN;
  out float vJoint;
  void main() {
    int piece = int(aPos.w + 0.5);
    vState = texelFetch(uState, ivec2(piece, 0), 0);
    vec4 row = texelFetch(uTable, ivec2(piece, 0), 0) * 255.0;
    vTable = ivec3(row.xyz + 0.5);
    vPart = int(row.w + 0.5);
    float seen = uGhosts > 0.5 ? vState.g : vState.r;
    if (seen < 0.004 || (uHalf > 0.5 && (uHalf > 1.5 ? uSide < 0.0 : uSide > 0.0) && float(piece) < uPairs)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 p = uLo + aPos.xyz / 65535.0 * uSize;
    vec3 n = unfold(aAtt.xy);
    vRest = p;
    vRestN = n;
    // How far this is from the nearest joint, where 1 is the edge of its colour. Only bone and cartilage take it.
    vJoint = 9.0;
    if (vTable.x == 0 || vTable.x == 3)
      for (int i = 0; i < uJointCount; i++) {
        vec4 j = uJoints[i];
        // A bone in the midline has both of a pair of joints on it.
        vec3 q = float(piece) < uPairs ? p : vec3(-abs(p.x), p.yz);
        vJoint = min(vJoint, length((q - j.xyz) * vec3(1.0, j.w < 0.0 ? 2.6 : 1.0, 1.0)) / abs(j.w));
      }
    // A piece being peeled away lifts off as it goes.
    p += n * (1.0 - vState.r) * (vTable.y == 0 && uGhosts < 0.5 ? 0.012 : 0.0);
    if (vTable.y > 0) p += n * 0.0009;
    // Nerves and small vessels are hair-thin at this scale, so they're drawn fuller, and fuller still when picked out.
    if (vTable.x > 4 && vTable.x < 8 && uPairs > 20.0) p += n * uFat * (vState.b > 0.01 ? 1.0 : vState.a > 0.3 ? 0.15 : 0.45);
    // Only the right limb moves, so the other is there to compare it with.
    mat4 rig = uRig[uSide > 0.0 || uBoth > 0.5 ? vTable.z : 0];
    p = (rig * vec4(p, 1.0)).xyz;
    n = mat3(rig) * n;
    p.x *= uSide; n.x *= uSide;
    // The trunk bends. The arms go with it in one piece, and the legs stay.
    if (vTable.z == 0 || vTable.z == 10) bendSpine(p, n);
    else if (vTable.z < 6 || vTable.z > 10) { p = (uShoulders * vec4(p, 1.0)).xyz; n = mat3(uShoulders) * n; }
    vec4 v = viewMatrix * vec4(p, 1.0);
    vN = mat3(viewMatrix) * n;
    vP = v.xyz;
    vAt = aAtt.zw;
    gl_Position = projectionMatrix * v;
    if (vTable.y > 0) gl_Position.z -= 0.0006 * gl_Position.w;
  }
`;
/** Which named part a point is in, and how surely, so that the line between two is smooth. */
const PARTS = /* glsl */ `
  uniform vec4 uShapes[${MOST_SHAPES * 3}];
  uniform int uShapeCount;
  flat in int vPart;
  in vec3 vRest;
  in vec3 vRestN;
  /** The nearest part and the next nearest, or -1. */
  ivec2 partsHere(out vec2 far) {
    far = vec2(1.0);
    if (vPart == ${UNPAINTED}) return ivec2(-1);
    if (vPart != ${BY_SHAPE} && vPart != ${BY_OTHER}) { far.x = 0.0; return ivec2(vPart, -1); }
    // Both sides of a bone in the midline are the same.
    float side = vRest.x > 0.0 ? -1.0 : 1.0;
    vec3 p = vRest * vec3(side, 1.0, 1.0);
    vec3 n = normalize(vRestN) * vec3(side, 1.0, 1.0);
    ivec2 who = ivec2(-1);
    // Small features first. The wider areas are looked at only for what's beside one, or if there's none here.
    for (int over = 1; over >= 0; over--) {
     if (over == 0 && who.x >= 0 && who.y >= 0) break;
     bool under = who.x >= 0;
     float near = 1.0;
     for (int i = 0; i < uShapeCount; i++) {
      vec4 a = uShapes[i * 3];
      vec4 b = uShapes[i * 3 + 1];
      vec4 f = uShapes[i * 3 + 2];
      vec3 ab = b.xyz - a.xyz;
      float d = distance(p, a.xyz + ab * clamp(dot(p - a.xyz, ab) / max(dot(ab, ab), 1e-10), 0.0, 1.0)) / a.w + f.w * max(0.0, 0.1 - dot(n, f.xyz)) * 3.0;
      int part = int(b.w + 0.5);
      if ((part >= 128) != (vPart == ${BY_OTHER})) continue;
      part %= 128;
      if ((part >= 64 ? 1 : 0) != over) continue;
      part %= 64;
      if (under) {
        if (d < near) { near = d; who.y = part; }
      } else if (d < far.x) {
        if (part != who.x) { far.y = far.x; who.y = who.x; }
        far.x = d;
        who.x = part;
      } else if (d < far.y && part != who.x) { far.y = d; who.y = part; }
     }
    }
    return who;
  }
`;
const FRAGMENT = /* glsl */ `
  precision highp float;
  ${PARTS}
  uniform vec4 uPaint[${MOST_PARTS}];
  uniform vec3 uKind[${COLOURS}];
  uniform vec3 uShade[${COLOURS}];
  uniform vec3 uPaper;
  uniform vec3 uOrigin;
  uniform vec3 uInsertion;
  uniform vec3 uJoint;
  uniform vec3 uRim;
  uniform float uGhosts;
  uniform float uDark;
  uniform float uGlass;
  in vec3 vN;
  in vec3 vP;
  in vec2 vAt;
  flat in vec4 vState;
  flat in ivec3 vTable;
  in float vJoint;
  out vec4 color;
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main() {
    vec3 n = normalize(vN);
    vec3 e = normalize(-vP);
    if (dot(n, e) < 0.0 && !gl_FrontFacing) n = -n;
    float facing = clamp(dot(n, e), 0.0, 1.0);
    int k = vTable.x;
    vec3 base = uKind[k];
    vec3 dark = uShade[k];
    if (k == 1 || k == 2 || k == 4) {
      float t = smoothstep(0.32, 0.68, vAt.y);
      base = mix(uKind[1], uKind[2], t);
      dark = mix(uShade[1], uShade[2], t);
    }
    if (vPart != ${UNPAINTED}) {
      vec2 far;
      ivec2 who = partsHere(far);
      if (who.x >= 0) {
        vec4 paint = uPaint[who.x];
        // Where one part meets the next, or bare bone, the two are blended over the width of a pixel.
        float gap = far.y - far.x;
        float edge = clamp(0.5 + gap / max(fwidth(gap), 1e-5), 0.0, 1.0);
        vec4 next = who.y >= 0 ? uPaint[who.y] : vec4(paint.rgb, 0.0);
        paint = vec4(mix(next.a > 0.0 ? next.rgb : paint.rgb, paint.rgb, edge), mix(next.a, paint.a, edge));
        // A muscle's tendons stay pale.
        float w = paint.a * (k == 1 ? 1.0 - 0.72 * smoothstep(0.32, 0.68, vAt.y) : 1.0);
        base = mix(base, paint.rgb, w);
        dark = mix(dark, paint.rgb * 0.4, w);
      }
    }
    if (uGhosts > 0.5) {
      float rim = pow(1.0 - facing, 2.2);
      float a = vState.g * (0.045 + 0.5 * rim);
      color = vec4(mix(base, uRim, 0.35 + 0.4 * rim) * a, a);
      return;
    }
    if (vState.r < 0.996 && vState.r < grain(gl_FragCoord.xy)) discard;
    vec3 key = normalize(vec3(-0.45, 0.72, 0.62));
    vec3 fill = normalize(vec3(0.85, 0.15, 0.35));
    float d = dot(n, key);
    float light = smoothstep(-0.55, 1.0, d);
    float ao = vAt.x;
    float lit = clamp(light * 0.86 + 0.16 * max(dot(n, fill), 0.0), 0.0, 1.0) * mix(0.42, 1.0, ao);
    vec3 c = mix(dark, base, lit);
    // The lightest planes warm towards the paper, as they would in a printed plate.
    c += (vec3(1.0) - c) * 0.16 * smoothstep(0.55, 1.0, d) * ao;
    vec3 h = normalize(key + e);
    float gloss = k == 1 ? 0.13 : k == 0 ? 0.05 : 0.09;
    c += gloss * pow(max(dot(n, h), 0.0), 26.0) * ao * (1.0 - 0.5 * vAt.y);
    // A thin darker edge, like the line round an engraving.
    c = mix(c, dark * 0.72, smoothstep(0.42, 0.06, facing) * 0.55);
    if (vTable.y == 1) c = uOrigin * mix(0.72, 1.08, lit);
    if (vTable.y == 2) c = uInsertion * mix(0.72, 1.08, lit);
    float grey = dot(c, vec3(0.3, 0.55, 0.15));
    vec3 back = mix(mix(vec3(grey), c, 0.22), uPaper, uDark > 0.5 ? 0.62 : 0.6);
    if (uGlass < 0.5) c = mix(c, back, vState.a);
    c = mix(c, uJoint * mix(0.6, 1.12, lit), 0.88 * smoothstep(1.04, 0.86, vJoint));
    c = mix(c, uJoint * mix(0.6, 1.12, lit), 0.8 * smoothstep(0.92, 1.0, vState.b));
    c = mix(c, c * 1.12 + 0.05, vState.b * (0.4 + 0.6 * pow(1.0 - facing, 1.5)));
    // In a still picture, what's pushed back is see-through instead, so it suits a page of any colour.
    float a = uGlass > 0.5 ? 1.0 - 0.74 * vState.a : 1.0;
    if (uGlass > 0.5) c = mix(c, mix(vec3(grey), c, 0.45), vState.a);
    color = vec4(c * a, a);
  }
`;
/** Draws which piece is where, for taps and for placing labels. */
const PICK_VERTEX = VERTEX.replace("void main() {", "flat out float vPiece;\n  void main() {\n    vPiece = aPos.w;");
const PICK = /* glsl */ `
  precision highp float;
  ${PARTS}
  flat in vec4 vState;
  flat in float vPiece;
  uniform float uPack;
  uniform float uSide;
  out vec4 color;
  void main() {
    if (vState.r < 0.5) discard;
    float p = floor(vPiece + 0.5) + 1.0;
    vec2 far;
    float part = float(partsHere(far).x + 1);
    color = vec4(mod(p, 256.0) / 255.0, (floor(p / 256.0) + uPack * 8.0) / 255.0, (part * 2.0 + (uSide < 0.0 ? 1.0 : 0.0)) / 255.0, 1.0);
  }
`;


interface Loaded {
  pack: Pack;
  pieces: [struct: number, role: Role, rig: number][];
  /** Which of its structure's pieces each one is, counting from 0. */
  nth: number[];
  pos: Uint16Array;
  lo: Vector3;
  size: number;
  idx: Uint32Array;
  /** Where each piece begins in idx, with the end last. */
  starts: Uint32Array;
  pairs: number;
}

export class Viewer {
  readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.05, 30);
  private readonly parts = new Group();
  private readonly loaded = new Map<Pack, Loaded>();
  private readonly loading = new Map<Pack, Promise<void>>();
  private readonly materials: ShaderMaterial[] = [];
  private readonly shared: Record<string, { value: unknown }>;
  private state = new Map<Pack, { now: Float32Array; to: Float32Array; texture: DataTexture; table: DataTexture }>();
  private look: (s: Structure, role: Role, pack: Pack) => Look = () => ({ solid: 1 });
  private view: View;
  private goal: View;
  private flight: { from: View; to: View; /** When it was first drawn, or 0. */ start: number; ms: number } | null = null;
  private pad: Pad = { top: 0, right: 0, bottom: 0, left: 0 };
  private width = 1;
  private height = 1;
  private frame = 0;
  private last = 0;
  private slow = 0;
  private moving: { pose: (k: number) => Pose; beats: Beats; /** How far into the round it is, in milliseconds. */ time: number; lead: { from: Pose; tight: number; ms: number; left: number } | null; strands: Strand[]; still: boolean } | null = null;
  /** Letting go of a movement: the pose it was in, on its way back to rest. */
  private settling: { from: Pose; tight: number; ms: number; left: number; strands: Strand[] } | null = null;
  /** A pose it's on its way to, set by hand. */
  private following: Pose | null = null;
  /** How far the muscle being shown has contracted, 0 to 1. */
  private tight = 0;
  /** Stops the movement being shown at a point, 0 to 1, so it can be dragged through by hand. */
  hold: number | null = null;
  /** Stops it where it is, to carry on from there. */
  paused = false;
  /** Inside a page that scrolls, the wheel and an upward swipe belong to the page. */
  inPage = false;
  /** Turned over, so that hands point up the way you see your own. */
  over = false;
  private strands: Mesh | null = null;
  private pose: Pose = {};
  private readonly target = new WebGLRenderTarget(1, 1);
  private spin = { az: 0, el: 0 };
  /** Called when the picture has stopped moving, which is when labels can be placed. */
  onRest: () => void = () => {};
  onMove: () => void = () => {};
  /** How far through the movement being shown, 0 to 1. */
  onPlay: (t: number) => void = () => {};

  constructor(
    readonly canvas: HTMLCanvasElement,
    start: View,
    private readonly reduced: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
    this.renderer.setClearColor(0, 0);
    this.scene.add(this.parts);
    this.view = { ...start };
    this.goal = { ...start };
    this.shared = {
      uKind: { value: [] },
      uShade: { value: [] },
      uPaper: { value: new Color() },
      uOrigin: { value: new Color() },
      uInsertion: { value: new Color() },
      uJoint: { value: new Color() },
      uJoints: { value: Array.from({ length: MOST_POINTS }, () => new Vector4()) },
      uJointCount: { value: 0 },
      uRim: { value: new Color() },
      uDark: { value: 0 },
      uRig: { value: rigs({}) },
      uSpine: { value: new Vector3() },
      uShoulders: { value: new Matrix4() },
      uHalf: { value: 0 },
      uBoth: { value: 0 },
      uFat: { value: 0 },
      uGlass: { value: 0 },
      uPaint: { value: Array.from({ length: MOST_PARTS }, () => new Vector4()) },
      uShapes: { value: Array.from({ length: MOST_SHAPES * 3 }, () => new Vector4()) },
      uShapeCount: { value: 0 },
    };
    this.theme();
    this.touch();
  }

  /** Reads the page's own colours, so the figure sits on the paper in light and dark. */
  theme() {
    const css = getComputedStyle(document.documentElement);
    const get = (name: string) => rgb(css.getPropertyValue(name).trim());
    const paper = get("--paper");
    const dark = paper.r + paper.g + paper.b < 1.5;
    this.shared.uDark!.value = dark ? 1 : 0;
    this.shared.uPaper!.value = paper;
    this.shared.uRim!.value = dark ? rgb("#cfe0ea") : rgb("#4a6272");
    this.shared.uOrigin!.value = rgb(css.getPropertyValue("--origin").trim() || "#b3261a");
    this.shared.uInsertion!.value = rgb(css.getPropertyValue("--insertion").trim() || "#2563b0");
    this.shared.uJoint!.value = rgb(css.getPropertyValue("--joint").trim() || "#1c8c7c");
    this.shared.uKind!.value = [...KINDS.map((k) => LIGHT[k][0]), ...BRAIN.map((b) => b[1])].map((c) => rgb(c).multiplyScalar(dark ? 0.94 : 1));
    this.dye();
    this.shared.uShade!.value = [...KINDS.map((k) => LIGHT[k][1]), ...BRAIN.map((b) => b[2])].map((c) => rgb(c).multiplyScalar(dark ? 0.8 : 1));
    this.wake();
  }

  load(pack: Pack): Promise<void> {
    let going = this.loading.get(pack);
    if (!going) {
      going = this.fetch(pack).catch((e) => {
        this.loading.delete(pack);
        throw e;
      });
      this.loading.set(pack, going);
    }
    return going;
  }

  private async fetch(pack: Pack) {
    const [res] = await Promise.all([fetch(packUrl(pack)), MeshoptDecoder.ready]);
    if (!res.ok) throw new Error(`${pack}: ${res.status}`);
    const buf = await res.arrayBuffer();
    if (this.dead) return;
    const headLength = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headLength))) as { v: number; i: number; paired: number; pairs: number; lo: [number, number, number]; size: number; bytes: [number, number, number]; pieces: Loaded["pieces"] };
    if (pack === "hand") for (const p of head.pieces) p[0] += structures.length;
    if (pack === "body") for (const p of head.pieces) if (!p[1]) p[2] = ROW[structures[p[0]]!.id] ?? p[2];
    let at = 4 + headLength;
    const next = (n: number) => new Uint8Array(buf, (at += n) - n, n);
    const pos = new Uint16Array(head.v * 4);
    const att = new Uint8Array(head.v * 4);
    const idx = new Uint32Array(head.i);
    MeshoptDecoder.decodeVertexBuffer(new Uint8Array(pos.buffer), head.v, 8, next(head.bytes[0]));
    MeshoptDecoder.decodeVertexBuffer(att, head.v, 4, next(head.bytes[1]));
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), head.i, 4, next(head.bytes[2]));

    const n = head.pieces.length;
    const table = new Uint8Array(n * 4);
    head.pieces.forEach(([s, role, rig], i) => {
      const own = pack === "brain" ? BRAIN.findIndex(([test]) => test.test(drawn[s]!.id)) : -1;
      table.set([own < 0 ? KINDS.indexOf(drawn[s]!.kind) : KINDS.length + own, role, rig, 255], i * 4);
    });
    const tableTexture = new DataTexture(table, n, 1, RGBAFormat, UnsignedByteType);
    const texture = new DataTexture(new Uint8Array(n * 4), n, 1, RGBAFormat, UnsignedByteType);
    for (const t of [tableTexture, texture]) {
      t.magFilter = t.minFilter = NearestFilter;
      t.needsUpdate = true;
    }
    this.state.set(pack, { now: new Float32Array(n * 4), to: new Float32Array(n * 4), texture, table: tableTexture });
    const lo = new Vector3(...head.lo);
    const starts = new Uint32Array(n + 1).fill(idx.length);
    for (let i = idx.length - 3; i >= 0; i -= 3) starts[pos[idx[i]! * 4 + 3]!] = i;
    for (let i = n - 1; i >= 0; i--) if (starts[i]! > starts[i + 1]!) starts[i] = starts[i + 1]!;
    const count = new Map<number, number>();
    const nth = head.pieces.map(([s, role]) => {
      if (role) return 0;
      const n = count.get(s) ?? 0;
      count.set(s, n + 1);
      return n;
    });
    this.loaded.set(pack, { pack, pieces: head.pieces, nth, pos, lo, size: head.size, idx, starts, pairs: head.pairs });

    const geometry = new BufferGeometry();
    geometry.setAttribute("aPos", new BufferAttribute(pos, 4));
    geometry.setAttribute("aAtt", new BufferAttribute(att, 4, true));
    for (const side of [1, -1] as const)
      for (const ghosts of [0, 1]) {
        if (side < 0 && !head.paired) continue;
        const own = { uState: { value: texture }, uTable: { value: tableTexture }, uLo: { value: lo }, uSize: { value: head.size }, uSide: { value: side }, uPairs: { value: head.pairs }, uGhosts: { value: ghosts } };
        const m = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...this.shared, ...own }, side: ghosts ? FrontSide : DoubleSide, transparent: !!ghosts, premultipliedAlpha: true, depthWrite: !ghosts });
        this.materials.push(m);
        const own_ = new BufferGeometry();
        own_.setAttribute("aPos", geometry.getAttribute("aPos"));
        own_.setAttribute("aAtt", geometry.getAttribute("aAtt"));
        const mesh = new Mesh(own_, m);
        mesh.frustumCulled = false;
        mesh.scale.x = side; // Only so that three.js knows which way round the triangles go.
        mesh.renderOrder = ghosts;
        mesh.userData = { ghosts, pack, side, pick: ghosts ? null : new ShaderMaterial({ glslVersion: GLSL3, vertexShader: PICK_VERTEX, fragmentShader: PICK, uniforms: { ...this.shared, ...own, uPack: { value: ORDER.indexOf(pack) } }, side: DoubleSide }) };
        this.parts.add(mesh);
      }
    this.applyLook(pack, true);
    this.number(pack);
    this.wake();
  }

  /* ---------- the parts of a structure ---------- */

  private painted: Paint | null = null;
  /** How strongly each part is coloured, on its way to 1 or 0. */
  private strength: number[] = [];
  /** Colours the named parts of a structure, each in its own colour, or stops. A change of colours alone fades from one to the next. */
  paint(paint: Paint | null) {
    const same = paint && this.painted && paint.of === this.painted.of && paint.shapes === this.painted.shapes;
    const glass = paint?.glass !== this.painted?.glass;
    this.painted = paint;
    if (glass) for (const pack of this.loaded.keys()) this.applyLook(pack, this.reduced);
    if (!same) {
      this.strength = (paint?.colours ?? []).map(() => 0);
      const all = this.shared.uShapes!.value as Vector4[];
      (paint?.shapes ?? []).forEach(({ part, a, b = a, r, over, other, facing }, i) => {
        all[i * 3]!.set(...a, r);
        all[i * 3 + 1]!.set(...b, part + (over ? 64 : 0) + (other ? 128 : 0));
        if (facing) all[i * 3 + 2]!.set(...facing, 1);
        else all[i * 3 + 2]!.set(0, 0, 0, 0);
      });
      this.shared.uShapeCount!.value = paint?.shapes.length ?? 0;
      for (const pack of this.loaded.keys()) this.number(pack);
    }
    if (this.reduced) this.strength = (paint?.colours ?? []).map((c) => (c ? 1 : 0));
    this.dye();
    this.wake();
  }
  /** Writes down which part each piece is. */
  private number(pack: Pack) {
    const { pieces, nth } = this.loaded.get(pack)!;
    const { table } = this.state.get(pack)!;
    const d = table.image.data as Uint8Array;
    pieces.forEach(([s, role], i) => {
      const part = role ? null : (this.painted?.of(drawn[s]!.id, nth[i]!, pack) ?? null);
      d[i * 4 + 3] = part === null ? UNPAINTED : part === "shapes" ? BY_SHAPE : part === "others" ? BY_OTHER : part;
    });
    table.needsUpdate = true;
  }
  /** Mixes the colours as strong as they are now. A part that's losing its colour keeps the last one it had. */
  private dye() {
    const all = this.shared.uPaint!.value as Vector4[];
    const css = getComputedStyle(document.documentElement);
    this.painted?.colours.forEach((name, i) => {
      if (name) {
        const c = rgb(css.getPropertyValue(name).trim() || "#888888");
        all[i]!.set(c.r, c.g, c.b, this.strength[i]!);
      } else all[i]!.w = this.strength[i]!;
    });
  }

  /** For still pictures: whatever is pushed back is see-through rather than mixed with the page. */
  glass() {
    this.shared.uGlass!.value = 1;
  }

  /** Moves both arms and legs together, for a body sitting or lying down. */
  both(on: boolean) {
    this.shared.uBoth!.value = on ? 1 : 0;
  }

  /** Takes away the nearer half of anything that comes in pairs, to show the inner surface of the other, or takes away the other. */
  halve(on: boolean, other = false) {
    this.shared.uHalf!.value = on ? (other ? 2 : 1) : 0;
    this.wake();
  }

  /** Colours the ends of the bones round these points, each with how far the colour spreads. */
  mark(points: readonly (readonly [number, number, number, number])[]) {
    const all = this.shared.uJoints!.value as Vector4[];
    points.forEach((p, i) => all[i]?.set(...p));
    this.shared.uJointCount!.value = Math.min(points.length, MOST_POINTS);
    this.wake();
  }

  has(pack: Pack) {
    return this.loaded.has(pack);
  }

  /** Changes how everything is drawn. It eases from one to the next unless motion is turned down. */
  setLook(look: (s: Structure, role: Role, pack: Pack) => Look, now = false) {
    this.look = look;
    for (const pack of this.loaded.keys()) this.applyLook(pack, now || this.reduced);
    this.wake();
  }

  private applyLook(pack: Pack, now: boolean) {
    const { pieces, nth } = this.loaded.get(pack)!;
    const st = this.state.get(pack)!;
    const glass = this.painted?.glass;
    const memo = new Map<number, Look>();
    pieces.forEach(([s, role], i) => {
      const key = s * 3 + role;
      let l = memo.get(key);
      if (!l) memo.set(key, (l = this.look(drawn[s]!, role, pack)));
      if (l.solid && glass?.(drawn[s]!.id, nth[i]!, pack)) l = { solid: 0, ghost: 0.2 };
      st.to.set([l.solid, l.ghost ?? 0, l.tint ? 1 : Math.min(0.9, l.glow ?? 0), l.faint ?? 0], i * 4);
    });
    if (now) st.now.set(st.to);
    this.upload(st);
    this.gather(pack);
  }

  /** Lists only the pieces that will be seen, so a peeled layer costs a phone nothing to draw. */
  private gather(pack: Pack) {
    const { idx, starts, pairs } = this.loaded.get(pack)!;
    const { now, to } = this.state.get(pack)!;
    for (const mesh of this.parts.children as Mesh[]) {
      if (mesh.userData.pack !== pack) continue;
      const k = mesh.userData.ghosts ? 1 : 0;
      const last = mesh.userData.side < 0 ? pairs : starts.length - 1;
      const show: number[] = [];
      let n = 0;
      for (let i = 0; i < last; i++) if (now[i * 4 + k]! > 0 || to[i * 4 + k]! > 0) {
        show.push(i);
        n += starts[i + 1]! - starts[i]!;
      }
      mesh.userData.empty = !n;
      mesh.visible = n > 0;
      if (!n) continue;
      let index = mesh.geometry.getIndex();
      if (!index || index.count < n) mesh.geometry.setIndex((index = new BufferAttribute(new Uint32Array(k ? n : last === pairs ? starts[pairs]! : idx.length), 1)));
      let at = 0;
      for (const i of show) {
        index.array.set(idx.subarray(starts[i]!, starts[i + 1]!), at);
        at += starts[i + 1]! - starts[i]!;
      }
      index.clearUpdateRanges();
      index.addUpdateRange(0, n);
      index.needsUpdate = true;
      mesh.geometry.setDrawRange(0, n);
    }
  }

  private upload(st: { now: Float32Array; texture: DataTexture }) {
    const d = st.texture.image.data as Uint8Array;
    for (let i = 0; i < d.length; i++) d[i] = Math.round(st.now[i]! * 255);
    st.texture.needsUpdate = true;
  }

  /** Says whether the size changed, which wipes the picture, so it may want drawing again straight away. */
  resize(width: number, height: number, pad: Pad): boolean {
    const sharp = Math.min(devicePixelRatio, 2.5);
    const wiped = width !== this.width || height !== this.height || sharp !== this.renderer.getPixelRatio();
    this.width = width;
    this.height = height;
    this.pad = pad;
    if (wiped) {
      this.renderer.setPixelRatio(sharp);
      this.renderer.setSize(width, height, false);
    }
    this.wake();
    return wiped;
  }

  /** Flies to a view, along a path that eases off at both ends. */
  fly(to: View, ms = 900) {
    // Go round the short way.
    const az = this.view.az + ((((to.az - this.view.az) % 360) + 540) % 360) - 180;
    this.spin = { az: 0, el: 0 };
    this.goal = { ...to, az };
    if (this.reduced || ms <= 0) {
      this.view = { ...this.goal };
      this.flight = null;
    } else this.flight = { from: { ...this.view }, to: this.goal, start: 0, ms };
    this.wake();
  }

  get where(): View {
    return { ...this.goal };
  }

  turn(az: number, el: number) {
    const way = this.over ? -1 : 1;
    this.flight = null;
    this.goal.az += az * way;
    this.goal.el = Math.max(-80, Math.min(85, this.goal.el + el * way));
    if (this.reduced) this.view = { ...this.goal, at: [...this.goal.at] };
    this.wake();
  }

  zoom(by: number, x = this.width / 2, y = this.height / 2) {
    this.flight = null;
    const before = this.under(x, y);
    this.goal.r = Math.max(0.018, Math.min(1.15, this.goal.r * by));
    const after = this.under(x, y);
    this.shift(before.sub(after));
    this.wake();
  }

  private pan(dx: number, dy: number) {
    const k = this.scale();
    const { right, up } = this.axes();
    this.shift(right.multiplyScalar(-dx * k).add(up.multiplyScalar(dy * k)));
  }

  private shift(v: Vector3) {
    this.goal.at = [this.goal.at[0] + v.x, this.goal.at[1] + v.y, this.goal.at[2] + v.z];
    const [x, y, z] = this.goal.at;
    this.goal.at = [Math.max(-0.4, Math.min(0.4, x)), Math.max(-0.02, Math.min(1.75, y)), Math.max(-0.25, Math.min(0.3, z))];
    this.wake();
  }

  /** Metres to a pixel at the point being looked at. */
  private scale() {
    return (2 * this.goal.r) / this.across(this.goal);
  }

  /** Pixels the circle in view should take up. */
  private across(v: View) {
    const w = Math.max(80, this.width - this.pad.left - this.pad.right);
    const h = Math.max(80, this.height - this.pad.top - this.pad.bottom);
    return Math.min(w / (v.wide ?? 1), h);
  }

  private axes() {
    const [a, e] = [this.goal.az * rad, this.goal.el * rad];
    const out = new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const right = new Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(this.over ? -1 : 1);
    return { out, right, up: out.clone().cross(right) };
  }

  /** The point in the plane being looked at that is under a pixel. */
  under(x: number, y: number) {
    const k = this.scale();
    const { right, up } = this.axes();
    const cx = (this.width + this.pad.left - this.pad.right) / 2;
    const cy = (this.height + this.pad.top - this.pad.bottom) / 2;
    return new Vector3(...this.goal.at).add(right.multiplyScalar((x - cx) * k)).add(up.multiplyScalar(-(y - cy) * k));
  }

  private aim(v: View) {
    this.shared.uFat!.value = Math.min(0.0032, v.r * 0.0075);
    const tall = (2 * v.r * this.height) / this.across(v);
    const dist = tall / 2 / Math.tan((FOV * rad) / 2);
    const [a, e] = [v.az * rad, v.el * rad];
    const c = this.camera;
    c.aspect = this.width / this.height;
    c.near = Math.max(0.02, dist - 1.4);
    c.far = dist + 1.6;
    c.position.set(v.at[0] + dist * Math.sin(a) * Math.cos(e), v.at[1] + dist * Math.sin(e), v.at[2] + dist * Math.cos(a) * Math.cos(e));
    c.up.set(0, this.over ? -1 : 1, 0);
    c.lookAt(...v.at);
    c.setViewOffset(this.width, this.height, (this.pad.right - this.pad.left) / 2, (this.pad.bottom - this.pad.top) / 2, this.width, this.height);
    c.updateMatrixWorld();
  }

  /** Where a point of the model lands on the canvas. */
  project(p: readonly [number, number, number], rig = 0): [number, number] {
    const v = new Vector3(...p).applyMatrix4((this.shared.uRig!.value as Matrix4[])[rig]!);
    lean(v, rig, this.pose);
    v.project(this.camera);
    return [((v.x + 1) / 2) * this.width, ((1 - v.y) / 2) * this.height];
  }

  /**
   * The side some structures are best seen from, with everything else drawn as it is about to be. The angle asked for wins
   * unless another shows a good deal more, so the body doesn't spin for nothing. If they'd still be out at the edge, or
   * out of the picture, it looks nearer to them.
   */
  best(ids: ReadonlySet<string>, from: View, part?: number): View {
    const kept = this.view;
    const eased = [...this.state.values()].map((st) => {
      const now = st.now;
      st.now = st.to;
      this.upload(st);
      return [st, now] as const;
    });
    const scale = Math.min(1, 150 / Math.max(this.width, this.height));
    // Of a pair, the one on the side being looked at.
    const left = from.at[0] > 0.03 ? 1 : 0;
    const [x0, x1, y0, y1] = [this.pad.left, this.width - this.pad.right, this.pad.top, this.height - this.pad.bottom];
    const count = (v: View) => {
      this.view = v;
      const d = this.read(0, 0, this.width, this.height, scale);
      const w = this.target.width;
      let [n, sx, sy] = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) {
        const s = this.who(d, i);
        if (!s || !ids.has(s.id) || (d[i + 2]! & 1) !== left || (part !== undefined && d[i + 2]! >> 1 !== part + 1)) continue;
        const [x, y] = [((i / 4) % w) / scale, this.height - Math.floor(i / 4 / w) / scale];
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        n++;
        sx += x;
        sy += y;
      }
      return { v, n, x: sx / (n || 1), y: sy / (n || 1) };
    };
    const seen = Array.from({ length: 12 }, (_, i) => ({ ...count({ ...from, az: from.az + i * 30 }), bias: i ? 1 : 1.3 }));
    const most = (a: (typeof seen)[number], b: (typeof seen)[number]) => (b.n * b.bias > a.n * a.bias ? b : a);
    let top = seen.reduce(most);
    top = [-24, 24].map((el) => ({ ...count({ ...top.v, el: Math.max(-60, Math.min(60, top.v.el + el)) }), bias: 0.5 })).reduce(most, { ...top, bias: 1 });
    this.view = kept;
    for (const [st, now] of eased) {
      st.now = now;
      this.upload(st);
    }
    this.aim(kept);
    if (!top.n) return from;
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const off = Math.hypot((top.x - cx) / (x1 - x0), (top.y - cy) / (y1 - y0));
    if (off < 0.3) return top.v;
    const goal = this.goal;
    this.goal = top.v;
    const to = this.under(cx + (top.x - cx) * 0.8, cy + (top.y - cy) * 0.8);
    this.goal = goal;
    return { ...top.v, at: [to.x, to.y, to.z] };
  }

  /** The point on the surface of some structures that's under a pixel, in the view being flown to. */
  under3(ids: ReadonlySet<string>, x: number, y: number): [number, number, number] | null {
    this.aim(this.goal);
    const from = this.camera.position.clone();
    const ray = new Vector3((x / this.width) * 2 - 1, 1 - (y / this.height) * 2, 0.5).unproject(this.camera).sub(from).normalize();
    this.aim(this.view);
    const half = this.shared.uHalf!.value as number;
    const flip = [new Vector3(1, 1, 1), new Vector3(-1, 1, 1)];
    let near = Infinity;
    const [a, b, c, e1, e2, p, q, t] = Array.from({ length: 8 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
    for (const l of this.loaded.values())
      l.pieces.forEach(([s, role], i) => {
        if (role || !ids.has(drawn[s]!.id)) return;
        for (const side of [1, -1]) {
          if (i < l.pairs ? half === (side < 0 ? 2 : 1) : side < 0) continue;
          const get = (v: Vector3, k: number) => v.set(l.pos[k * 4]!, l.pos[k * 4 + 1]!, l.pos[k * 4 + 2]!).multiplyScalar(l.size / 65535).add(l.lo).multiply(flip[side < 0 ? 1 : 0]!);
          for (let k = l.starts[i]!; k < l.starts[i + 1]!; k += 3) {
            get(a, l.idx[k]!);
            get(b, l.idx[k + 1]!);
            get(c, l.idx[k + 2]!);
            e1.subVectors(b, a);
            e2.subVectors(c, a);
            p.crossVectors(ray, e2);
            const det = e1.dot(p);
            if (Math.abs(det) < 1e-12) continue;
            t.subVectors(from, a);
            const u = t.dot(p) / det;
            if (u < 0 || u > 1) continue;
            q.crossVectors(t, e1);
            const w = ray.dot(q) / det;
            if (w < 0 || u + w > 1) continue;
            const d = e2.dot(q) / det;
            if (d > 0 && d < near) near = d;
          }
        }
      });
    if (near === Infinity) return null;
    from.addScaledVector(ray, near);
    return [from.x, from.y, from.z];
  }

  /* ---------- drawing ---------- */

  private dead = false;
  wake() {
    if (!this.frame && !this.dead) this.frame = requestAnimationFrame(this.draw);
  }

  private draw = (t: number) => {
    this.frame = 0;
    if (this.dead) return;
    const busyBefore = this.last > 0;
    const since = busyBefore ? Math.max(0, t - this.last) / 1000 : 0.016;
    const dt = Math.min(0.05, since);
    this.last = t;
    let busy = false;

    if (this.flight) {
      const f = this.flight;
      // The clock starts at the first picture, or getting a muscle ready to move would use up the start of the flight.
      f.start ||= performance.now();
      const k = Math.min(1, Math.max(0, (performance.now() - f.start) / f.ms));
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      const mix = (a: number, b: number) => a + (b - a) * e;
      const far = Math.hypot(f.to.at[0] - f.from.at[0], f.to.at[1] - f.from.at[1], f.to.at[2] - f.from.at[2]);
      // Pull back a little on the way when going a long distance, so it reads as travel and not a slide.
      const lift = 1 + Math.sin(Math.PI * k) * Math.min(0.5, far * 0.7);
      this.view = { at: [0, 1, 2].map((i) => mix(f.from.at[i]!, f.to.at[i]!)) as View["at"], r: Math.exp(mix(Math.log(f.from.r), Math.log(f.to.r))) * lift, az: mix(f.from.az, f.to.az), el: mix(f.from.el, f.to.el), wide: mix(f.from.wide ?? 1, f.to.wide ?? 1) };
      if (k >= 1) {
        this.flight = null;
        this.view = { ...f.to };
      } else busy = true;
    } else {
      if (Math.abs(this.spin.az) + Math.abs(this.spin.el) > 2) {
        this.goal.az += this.spin.az * dt * (this.over ? -1 : 1);
        this.goal.el = Math.max(-80, Math.min(85, this.goal.el + this.spin.el * dt));
        const slow = Math.exp(-dt * 4.2);
        this.spin.az *= slow;
        this.spin.el *= slow;
        busy = true;
      }
      const k = 1 - Math.exp(-dt * 18);
      const v = this.view;
      const g = this.goal;
      const near = (a: number, b: number) => a + (b - a) * k;
      const next: View = { at: [near(v.at[0], g.at[0]), near(v.at[1], g.at[1]), near(v.at[2], g.at[2])], r: near(v.r, g.r), az: near(v.az, g.az), el: near(v.el, g.el), wide: g.wide };
      const left = Math.abs(next.az - g.az) + Math.abs(next.el - g.el) + 100 * (Math.abs(next.r - g.r) / g.r) + (300 * Math.hypot(next.at[0] - g.at[0], next.at[1] - g.at[1], next.at[2] - g.at[2])) / g.r;
      if (left > 0.05) busy = true;
      this.view = left > 0.05 ? next : { ...g, at: [...g.at] };
    }

    // What a movement hid comes back once the bones have gone home, or it would hang where they used to be.
    for (const [pack, st] of this.settling ? [] : this.state) {
      let changed = false;
      let left = false;
      for (let i = 0; i < st.now.length; i++) {
        const d = st.to[i]! - st.now[i]!;
        if (!d) continue;
        changed = true;
        st.now[i] = Math.abs(d) < 0.012 ? st.to[i]! : st.now[i]! + d * (1 - Math.exp(-dt * 9));
        left ||= st.now[i] !== st.to[i];
      }
      if (changed) {
        this.upload(st);
        if (!left) this.gather(pack);
        busy = true;
      }
    }

    if (this.painted?.colours.some((c, i) => this.strength[i] !== (c ? 1 : 0))) {
      const step = 1 - Math.exp(-dt * 8);
      this.painted.colours.forEach((c, i) => {
        const [to, now] = [c ? 1 : 0, this.strength[i]!];
        this.strength[i] = Math.abs(to - now) < 0.02 ? to : now + (to - now) * step;
      });
      this.dye();
      busy = true;
    }

    if (this.moving) {
      const m = this.moving;
      const going = !m.still && !this.paused && this.hold === null;
      // Counted in frames drawn, so it waits while the app is out of sight and doesn't skip when a frame is late.
      const ms = Math.min(0.1, since) * 1000;
      if (going && m.lead) m.lead.left -= ms;
      else if (going) m.time += ms;
      if (m.lead && (m.lead.left <= 0 || this.hold !== null || m.still)) m.lead = null;
      const { k, slider } = this.hold !== null ? { k: this.hold, slider: this.hold } : m.still ? { k: 1, slider: 1 } : m.beats.at(m.time);
      // A movement that starts somewhere else glides there first, so nothing jumps.
      const x = m.lead ? glide(1 - m.lead.left / m.lead.ms) : 1;
      this.setPose(m.lead ? mixPose(m.lead.from, m.pose(k), x) : m.pose(k));
      this.drawStrands(m.strands, m.lead ? m.lead.tight + (k - m.lead.tight) * x : k);
      this.onPlay(slider);
      if (going) busy = true;
    } else if (this.settling) {
      const s = this.settling;
      s.left -= Math.min(0.1, since) * 1000;
      busy = true;
      if (s.left > 0) {
        const x = glide(1 - s.left / s.ms);
        this.setPose(mixPose(s.from, {}, x));
        this.drawStrands(s.strands, s.tight * (1 - x));
      } else {
        this.settling = null;
        this.setPose({});
        this.dropStrands();
      }
    } else if (this.following) {
      const to = this.following;
      // No faster than 450 degrees a second, so that a long way isn't mostly over in the first picture.
      const next = mixPose(this.pose, to, Math.min(1 - Math.exp(-dt * 16), (450 * dt) / Math.max(1, furthest(this.pose, to))));
      if (furthest(next, to) < 0.1) this.following = null;
      else busy = true;
      this.setPose(this.following ? next : to);
    }

    // A phone that can't keep up gets fewer pixels, not fewer frames. One that's saving its battery
    // draws 30 a second, which is fine. Changing the size wipes the picture, so it's done just before drawing.
    if (busyBefore && dt > 0.04) this.slow++;
    else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 24 && this.renderer.getPixelRatio() > 1.25) {
      this.slow = 0;
      this.renderer.setPixelRatio(this.renderer.getPixelRatio() * 0.75);
      this.renderer.setSize(this.width, this.height, false);
    }
    this.aim(this.view);
    this.renderer.render(this.scene, this.camera);
    this.onMove();
    if (busy) this.wake();
    else {
      this.last = 0;
      this.onRest();
    }
  };

  private setPose(p: Pose) {
    this.pose = p;
    this.shared.uRig!.value = rigs(p);
    this.shared.uShoulders!.value = shoulders(p);
    this.shared.uSpine!.value = new Vector3((p.spineX ?? 0) * rad, (p.spineY ?? 0) * rad, (p.spineZ ?? 0) * rad);
    if (this.ropes.length) this.drawRopes();
  }

  /* ---------- the long tendons of the fingers ---------- */

  private ropes: { mesh: Mesh; points: { at: Vector3; rig: number }[] }[] = [];
  private ropesLeft = false;
  /**
   * Draws the flexor tendon of some fingers, held against the bones by the pulleys. Without a pulley, the tendon takes a
   * short cut there. The model's own tendons are one piece with their muscles, so they can't bend with the fingers.
   */
  tendons(fingers: readonly number[], without: readonly string[] = [], left = false) {
    this.ropesLeft = left;
    for (const { mesh } of this.ropes) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as ShaderMaterial).dispose();
    }
    this.ropes = (hand.ropes as { finger: number; rope: { under?: string; rig: number; at: number[] }[] }[])
      .filter((r) => fingers.includes(r.finger))
      .map(({ finger, rope }) => {
        const g = new BufferGeometry();
        const n = (ROPE.rings + 1) * ROPE.sides;
        for (const k of ["position", "normal"]) g.setAttribute(k, new BufferAttribute(new Float32Array(n * 3), 3));
        const ix: number[] = [];
        for (let r = 0; r < ROPE.rings; r++) for (let k = 0; k < ROPE.sides; k++) {
          const [a, b] = [r * ROPE.sides + k, r * ROPE.sides + ((k + 1) % ROPE.sides)];
          ix.push(a, b, a + ROPE.sides, b, b + ROPE.sides, a + ROPE.sides);
        }
        g.setIndex(ix);
        const m = new ShaderMaterial({
          glslVersion: GLSL3,
          side: DoubleSide,
          uniforms: { ...this.shared },
          vertexShader: "out vec3 vN; void main() { vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: `precision highp float; uniform vec3 uKind[${COLOURS}]; uniform vec3 uShade[${COLOURS}]; in vec3 vN; out vec4 color;
            void main() { color = vec4(mix(uShade[1], uKind[1], smoothstep(-0.6, 1.0, dot(normalize(vN), normalize(vec3(-0.45, 0.72, 0.62))))), 1.0); }`,
        });
        const mesh = new Mesh(g, m);
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        return { mesh, points: [...this.above(finger), ...rope.slice(1).filter((p) => !p.under || !without.includes(p.under)).map((p) => ({ at: new Vector3(p.at[0], p.at[1], p.at[2]), rig: p.rig }))] };
      });
    this.drawRopes();
    this.wake();
  }

  /** Where a finger's tendon has come from: through the carpal tunnel, side by side with the others, and down the forearm. */
  private readonly above = (finger: number) => [
    { rig: RIG.radius, at: new Vector3(-0.2495 - (3.5 - finger) * 0.003, 0.905, 0.0235) },
    { rig: RIG.radius, at: new Vector3(-0.2555 - (3.5 - finger) * 0.003, 0.872, 0.0315) },
    { rig: RIG.hand, at: new Vector3(-0.26 - (3.5 - finger) * 0.0035, 0.842, 0.0375) },
  ];

  private drawRopes() {
    for (const { mesh, points } of this.ropes) {
      const line = new CatmullRomCurve3(points.map((p) => this.place(p.at, p.rig)), false, "centripetal");
      const pos = mesh.geometry.getAttribute("position").array as Float32Array;
      const nor = mesh.geometry.getAttribute("normal").array as Float32Array;
      for (let r = 0; r <= ROPE.rings; r++) {
        const t = r / ROPE.rings;
        const p = line.getPoint(t);
        const along = line.getTangent(t);
        const x = new Vector3(1, 0, 0).addScaledVector(along, -along.x).normalize();
        const y = along.clone().cross(x);
        // The left hand is the mirror image of the right.
        if (this.ropesLeft) for (const v of [p, x, y]) v.x *= -1;
        for (let k = 0; k < ROPE.sides; k++) {
          const a = (k / ROPE.sides) * Math.PI * 2;
          const o = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
          nor.set([o.x, o.y, o.z], (r * ROPE.sides + k) * 3);
          pos.set([p.x + o.x * ROPE.thick, p.y + o.y * ROPE.thick, p.z + o.z * ROPE.thick], (r * ROPE.sides + k) * 3);
        }
      }
      for (const k of ["position", "normal"]) mesh.geometry.getAttribute(k).needsUpdate = true;
    }
  }

  private edge: Mesh | null = null;
  /** Draws a climbing hold on a wall, with this point in the middle of where the fingertips press. Its top is the way the fingers point. */
  ledge(at: Vector3 | null) {
    if (this.edge) {
      this.scene.remove(this.edge);
      this.edge.geometry.dispose();
      (this.edge.material as ShaderMaterial).dispose();
      this.edge = null;
    }
    this.wake();
    if (!at) return;
    const [pos, nor]: [number[], number[]] = [[], []];
    // Each is an outline seen from the side, in millimetres down from the top and out from the palm, drawn out sideways.
    const block = (outline: [down: number, out: number][], from: number, to: number) => {
      const put = (x: number, [y, z]: [number, number], n: [number, number, number]) => {
        pos.push(at.x + x / 1000, at.y + y / 1000, at.z + z / 1000);
        nor.push(...n);
      };
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length]!;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: [number, number, number] = [0, (b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        for (const [x, p] of [[from, a], [to, a], [to, b], [from, a], [to, b], [from, b]] as const) put(x, p, n);
        if (i && i < outline.length - 1) for (const x of [from, to]) for (const p of [outline[0]!, a, b]) put(x, p, [x === from ? -1 : 1, 0, 0]);
      });
    };
    block([[3, -13], [0.8, -12.2], [0, -10], [0, 14], [30, 14], [24, -9], [20, -12]], -24, 41);
    block([[-34, 14], [-34, 18], [46, 18], [46, 14]], -25, 44);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
    const m = new ShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      uniforms: { uDark: this.shared.uDark! },
      vertexShader: "out vec3 vN; out vec3 vP; void main() { vN = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.0); vP = v.xyz; gl_Position = projectionMatrix * v; }",
      fragmentShader: `precision highp float; uniform float uDark; in vec3 vN; in vec3 vP; out vec4 color;
        void main() { vec3 n = normalize(vN); if (dot(n, vP) > 0.0) n = -n; float lit = smoothstep(-0.7, 1.0, dot(n, normalize(vec3(-0.45, 0.72, 0.62))));
          color = vec4(mix(vec3(0.33, 0.41, 0.46), vec3(0.72, 0.79, 0.82), lit) * mix(1.0, 0.8, uDark), 1.0); }`,
    });
    this.edge = new Mesh(g, m);
    this.edge.frustumCulled = false;
    this.scene.add(this.edge);
  }

  /* ---------- showing what a muscle does ---------- */

  /** Bends the joint the way the muscle does, with its line of pull drawn from its origin to its insertion. */
  play(ids: readonly string[], move: MoveName | { pose: (k: number) => Pose; course?: Course; /** Starts here, 0 to 1, and not by gliding to the beginning. */ at?: number; /** Or this far into the round, in milliseconds. */ time?: number; /** Moves even when motion is turned down, because it was asked for. */ asked?: boolean } | null, gently = false) {
    // Already on its way back, so there's nothing to start again.
    if (!move && gently && this.settling) return;
    this.hold = null;
    this.paused = false;
    this.settling = this.following = null;
    if (!move && gently && this.moving && !this.reduced) {
      const ms = 0.5 * timeFor(this.pose, {});
      this.settling = { from: this.pose, tight: this.tight, ms, left: ms, strands: this.moving.strands };
      this.moving = null;
      this.wake();
      return;
    }
    this.dropStrands();
    if (!move) {
      this.setPose({});
      this.moving = null;
      this.tight = 0;
      this.wake();
      return;
    }
    const named: Move | null = typeof move === "string" ? MOVES[move] : null;
    const course: Course = named ? { from: named.from ?? {}, to: named.to } : ((move as { course?: Course }).course ?? { from: {}, to: {} });
    const beats = beatsOf(course);
    const [pose, time, asked] = typeof move === "string" ? [(k: number) => mixPose(course.from, course.to, k), undefined, false] : [move.pose, move.time ?? (move.at === undefined ? undefined : beats.when(move.at)), move.asked];
    const ms = 0.7 * timeFor(this.pose, pose(0));
    const near = time !== undefined || furthest(this.pose, pose(0)) < 1;
    this.moving = { pose, beats, time: time ?? 0, lead: near ? null : { from: this.pose, tight: this.tight, ms, left: ms }, still: this.reduced && !asked, strands: ids.flatMap((id) => this.makeStrands(id, ids.length > 1 ? 5 : 9)) };
    this.wake();
  }

  /** Bends to a pose and stays there. It keeps up with a slider, and takes a moment over anything further. */
  bend(to: Pose, now = false) {
    this.hold = null;
    this.paused = false;
    this.moving = this.settling = this.following = null;
    this.dropStrands();
    this.tight = 0;
    if (now || this.reduced) this.setPose(to);
    else this.following = to;
    this.wake();
  }

  /** How far into the round it is, in milliseconds, to carry on from later. */
  get reached() {
    return !this.moving ? 0 : this.hold === null ? this.moving.time : this.moving.beats.when(this.hold);
  }

  /** Carries on: from where it was stopped, or from where it's been dragged to. */
  resume() {
    if (this.moving) this.moving.time = this.reached;
    this.hold = null;
    this.paused = false;
    this.wake();
  }

  /** Draws straight away, so that there's a picture before the canvas is shown. */
  drawNow() {
    cancelAnimationFrame(this.frame);
    this.draw(performance.now());
  }

  private dropStrands() {
    if (!this.strands) return;
    this.scene.remove(this.strands);
    this.strands.geometry.dispose();
    (this.strands.material as ShaderMaterial).dispose();
    this.strands = null;
  }

  /** The point on some structures that comes closest to another point. */
  closest(ids: readonly string[], to: readonly [number, number, number]): [number, number, number] | null {
    const p = new Vector3(...to);
    let best: Vector3 | null = null;
    for (const b of this.loaded.values()) {
      const want = new Set(b.pieces.flatMap(([s, r], i) => (!r && ids.includes(drawn[s]!.id) ? [i] : [])));
      if (!want.size) continue;
      const v = new Vector3();
      for (let i = 0; i < b.pos.length; i += 4) {
        if (!want.has(b.pos[i + 3]!)) continue;
        v.set(b.pos[i]!, b.pos[i + 1]!, b.pos[i + 2]!).multiplyScalar(b.size / 65535).add(b.lo);
        if (!best || v.distanceToSquared(p) < best.distanceToSquared(p)) best = v.clone();
      }
    }
    return best && [best.x, best.y, best.z];
  }

  /** Points on the model belonging to one role of a structure, with the bone group each rides on. */
  private points(id: string, role: Role): { p: Vector3; rig: number }[] {
    const b = this.loaded.get("body");
    if (!b) return [];
    const want = new Map(b.pieces.flatMap(([s, r, rig], i) => (drawn[s]!.id === id && r === role ? [[i, rig] as const] : [])));
    const out: { p: Vector3; rig: number }[] = [];
    if (!want.size) return out;
    for (let i = 0; i < b.pos.length; i += 4) {
      const rig = want.get(b.pos[i + 3]!);
      if (rig !== undefined) out.push({ p: new Vector3(b.pos[i]!, b.pos[i + 1]!, b.pos[i + 2]!).multiplyScalar(b.size / 65535).add(b.lo), rig });
    }
    return out;
  }

  private readonly guessed = new Map<string, { p: Vector3; rig: number }[]>();
  /** One end of a muscle: the patch the model gives, or where its belly comes closest to the bones listed in GRIPS. */
  private endOf(id: string, role: 1 | 2): { p: Vector3; rig: number }[] {
    const grip = GRIPS[id]?.[role - 1];
    if (!grip) return this.points(id, role);
    const key = `${id}/${role}`;
    const known = this.guessed.get(key);
    if (known) return known;
    const b = this.loaded.get("body");
    const all = this.points(id, 0);
    if (!b || !all.length) return [];
    const belly = all.filter((_, i) => i % Math.ceil(all.length / 500) === 0);
    const rig = b.pieces.map(([s, r, g]) => (!r && drawn[s]!.kind === "bone" && grip.near.includes(g) && (!grip.only || grip.only.test(drawn[s]!.id)) ? g : -1));
    const [lo, hi] = [belly.reduce((a, x) => a.min(x.p), new Vector3(9, 9, 9)).subScalar(0.04), belly.reduce((a, x) => a.max(x.p), new Vector3(-9, -9, -9)).addScalar(0.04)];
    const bones: { p: Vector3; rig: number }[] = [];
    for (let i = 0; i < b.pos.length; i += 4) {
      const g = rig[b.pos[i + 3]!]!;
      if (g < 0) continue;
      const p = new Vector3(b.pos[i]!, b.pos[i + 1]!, b.pos[i + 2]!).multiplyScalar(b.size / 65535).add(b.lo);
      if (grip.far || (p.x > lo.x && p.y > lo.y && p.z > lo.z && p.x < hi.x && p.y < hi.y && p.z < hi.z)) bones.push({ p, rig: g });
    }
    if (!bones.length) return [];
    const near = belly
      .map((x) => {
        let [best, d] = [bones[0]!, Infinity];
        for (const q of bones) {
          const e = q.p.distanceToSquared(x.p);
          if (e < d) [best, d] = [q, e];
        }
        return { p: x.p, rig: grip.rides ?? best.rig, d: Math.sqrt(d) };
      })
      .sort((x, y) => x.d - y.d);
    const out = near.filter((x, i) => i < 8 || x.d < near[0]!.d + (grip.within ?? 0.003)).map(({ p, rig: g }) => ({ p, rig: g }));
    this.guessed.set(key, out);
    return out;
  }
  /** Whether a muscle can be drawn as strands, which go with the bones, and not whole, which only bends with the trunk. */
  pulls(id: string) {
    return this.endOf(id, 1).length > 0 && this.endOf(id, 2).length > 0;
  }

  /** Where a muscle starts and ends, for the words Origin and Insertion. With `near`, the part of it closest to there. */
  attachment(id: string, role: 1 | 2, near?: readonly [number, number, number]): { at: [number, number, number]; rig: number } | null {
    const pts = this.points(id, role);
    if (!pts.length) return null;
    const mid = near ? new Vector3(...near) : pts.reduce((s, x) => s.add(x.p), new Vector3()).divideScalar(pts.length);
    const best = pts.reduce((a, x) => (x.p.distanceToSquared(mid) < a.p.distanceToSquared(mid) ? x : a));
    return { at: [best.p.x, best.p.y, best.p.z], rig: best.rig };
  }

  private makeStrands(id: string, most: number): Strand[] {
    const from = this.endOf(id, 1);
    const to = this.endOf(id, 2);
    const belly = this.points(id, 0);
    if (!from.length || !to.length || !belly.length) return [];
    // Spread over the attachment, each as far as possible from those already chosen.
    const spread = (pts: { p: Vector3; rig: number }[], n: number) => {
      const mid = pts.reduce((s, x) => s.add(x.p), new Vector3()).divideScalar(pts.length);
      const out = [pts.reduce((a, x) => (x.p.distanceToSquared(mid) < a.p.distanceToSquared(mid) ? x : a))];
      while (out.length < n) {
        let [best, far] = [pts[0]!, -1];
        for (const x of pts) {
          const d = Math.min(...out.map((o) => o.p.distanceToSquared(x.p)));
          if (d > far) [best, far] = [x, d];
        }
        if (far < 0.004 ** 2) break;
        out.push(best);
      }
      return out;
    };
    const starts = spread(from, most);
    const ends = spread(to, 5);
    const used = new Map<unknown, number>();
    return starts.map((s) => {
      const end = ends.reduce((a, x) => (x.p.distanceTo(s.p) + 0.012 * (used.get(x) ?? 0) < a.p.distanceTo(s.p) + 0.012 * (used.get(a) ?? 0) ? x : a));
      used.set(end, (used.get(end) ?? 0) + 1);
      const via = [1 / 3, 2 / 3].map((t) => {
        const m = s.p.clone().lerp(end.p, t);
        const near = belly.reduce((a, x) => (x.p.distanceToSquared(m) < a.p.distanceToSquared(m) ? x : a));
        // The belly goes with the bone it lies against, so it stays on the right side of a joint as it bends.
        return { p: near.p.clone(), rig: this.nearestBone(near.p, between(s.rig, end.rig)) };
      });
      const rest = s.p.distanceTo(end.p);
      const bulge = via.map((v, i) => Math.max(0.3, v.p.distanceTo(s.p.clone().lerp(end.p, (i + 1) / 3)) / rest));
      return { a: s.p, ra: s.rig, b: end.p, rb: end.rig, via, rest, bulge };
    });
  }

  private nearestBone(p: Vector3, rigs: Set<number>): number {
    const b = this.loaded.get("body")!;
    const rig = b.pieces.map(([s, role, r]) => (!role && drawn[s]!.kind === "bone" && rigs.has(r) ? r : -1));
    const k = b.size / 65535;
    let [best, near] = [[...rigs][0]!, Infinity];
    for (let i = 0; i < b.pos.length; i += 4) {
      const r = rig[b.pos[i + 3]!]!;
      if (r < 0) continue;
      const d = (b.pos[i]! * k + b.lo.x - p.x) ** 2 + (b.pos[i + 1]! * k + b.lo.y - p.y) ** 2 + (b.pos[i + 2]! * k + b.lo.z - p.z) ** 2;
      if (d < near) [best, near] = [r, d];
    }
    return best;
  }

  private place(p: Vector3, rig: number) {
    return lean(p.clone().applyMatrix4((this.shared.uRig!.value as Matrix4[])[rig]!), rig, this.pose);
  }

  private drawStrands(list: Strand[], tight: number) {
    this.tight = tight;
    if (!list.length) return;
    const RINGS = 20;
    const SIDES = 6;
    if (!this.strands) {
      const g = new BufferGeometry();
      const n = list.length * (RINGS + 1) * SIDES;
      g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("normal", new BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("along", new BufferAttribute(new Float32Array(n), 1));
      const ix: number[] = [];
      list.forEach((_, s) => {
        const o = s * (RINGS + 1) * SIDES;
        for (let r = 0; r < RINGS; r++) for (let k = 0; k < SIDES; k++) {
          const [a, b] = [o + r * SIDES + k, o + r * SIDES + ((k + 1) % SIDES)];
          ix.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
      });
      g.setIndex(ix);
      const m = new ShaderMaterial({
        glslVersion: GLSL3,
        side: DoubleSide,
        uniforms: { ...this.shared },
        vertexShader: "in float along; out vec3 vN; out float vA; void main() { vN = normalMatrix * normal; vA = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `precision highp float; uniform vec3 uKind[${COLOURS}]; uniform vec3 uShade[${COLOURS}]; in vec3 vN; in float vA; out vec4 color;
          void main() { vec3 n = normalize(vN); float l = smoothstep(-0.6, 1.0, dot(n, normalize(vec3(-0.45, 0.72, 0.62)))); float t = smoothstep(0.2, 0.08, min(vA, 1.0 - vA)); color = vec4(mix(mix(uShade[1], uKind[1], l), mix(uShade[2], uKind[2], l), t), 1.0); }`,
      });
      this.strands = new Mesh(g, m);
      this.strands.frustumCulled = false;
      this.scene.add(this.strands);
    }
    const g = this.strands.geometry;
    const pos = g.getAttribute("position").array as Float32Array;
    const nor = g.getAttribute("normal").array as Float32Array;
    const alo = g.getAttribute("along").array as Float32Array;
    let w = 0;
    let q = 0;
    for (const s of list) {
      const a = this.place(s.a, s.ra);
      const b = this.place(s.b, s.rb);
      // As the ends come together, the middle comes in with them. Left where it was, the strand would curl into a loop.
      const [v1, v2] = s.via.map((v, i) => {
        const line = a.clone().lerp(b, (i + 1) / 3);
        const off = this.place(v.p, v.rig).sub(line);
        return line.add(off.clampLength(0, s.bulge[i]! * a.distanceTo(b)));
      }) as [Vector3, Vector3];
      // The cubic that passes through both of the points on the muscle's belly.
      const c1 = a.clone().multiplyScalar(-5 / 6).add(v1.clone().multiplyScalar(3)).add(v2.clone().multiplyScalar(-1.5)).add(b.clone().multiplyScalar(1 / 3));
      const c2 = a.clone().multiplyScalar(1 / 3).add(v1.clone().multiplyScalar(-1.5)).add(v2.clone().multiplyScalar(3)).add(b.clone().multiplyScalar(-5 / 6));
      const at = (t: number) => {
        const u = 1 - t;
        return a.clone().multiplyScalar(u ** 3).add(c1.clone().multiplyScalar(3 * u * u * t)).add(c2.clone().multiplyScalar(3 * u * t * t)).add(b.clone().multiplyScalar(t ** 3));
      };
      const thick = Math.min(0.0042, 0.0016 + s.rest * 0.011);
      for (let r = 0; r <= RINGS; r++) {
        const t = r / RINGS;
        const p = at(t);
        const d = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize();
        const x = new Vector3(0.3, 0.2, 1).cross(d).normalize();
        const y = d.clone().cross(x);
        const radius = thick * (0.42 + Math.sin(Math.PI * t) * (0.6 + 0.55 * tight));
        for (let k = 0; k < SIDES; k++) {
          const ang = (k / SIDES) * Math.PI * 2;
          const o = x.clone().multiplyScalar(Math.cos(ang)).add(y.clone().multiplyScalar(Math.sin(ang)));
          nor.set([o.x, o.y, o.z], w);
          pos.set([p.x + o.x * radius, p.y + o.y * radius, p.z + o.z * radius], w);
          alo[q++] = t;
          w += 3;
        }
      }
    }
    for (const k of ["position", "normal", "along"]) g.getAttribute(k).needsUpdate = true;
  }

  /* ---------- finding things ---------- */

  private read(x: number, y: number, w: number, h: number, scale: number): Uint8Array {
    const out = this.trace(x, y, w, h, scale);
    this.renderer.readRenderTargetPixels(this.target, 0, 0, this.target.width, this.target.height, out);
    return out;
  }
  /** Draws which structure is where, in colours that stand for them, ready to be read back. */
  private trace(x: number, y: number, w: number, h: number, scale: number): Uint8Array {
    const [tw, th] = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
    this.target.setSize(tw, th);
    this.aim(this.view);
    const c = this.camera;
    const [ox, oy] = [(this.pad.right - this.pad.left) / 2, (this.pad.bottom - this.pad.top) / 2];
    c.setViewOffset(this.width, this.height, ox + x, oy + y, w, h);
    const kept = this.parts.children.map((m) => (m as Mesh).material);
    const strands = this.strands?.visible;
    if (this.strands) this.strands.visible = false;
    for (const r of this.ropes) r.mesh.visible = false;
    if (this.edge) this.edge.visible = false;
    const r = this.renderer;
    r.setRenderTarget(this.target);
    r.clear();
    const out = new Uint8Array(tw * th * 4);
    for (const m of this.parts.children as Mesh[]) {
      m.visible = !m.userData.ghosts && !m.userData.empty;
      if (m.userData.pick) m.material = m.userData.pick as ShaderMaterial;
    }
    r.render(this.scene, c);
    r.setRenderTarget(null);
    (this.parts.children as Mesh[]).forEach((m, i) => {
      m.visible = !m.userData.empty;
      m.material = kept[i]!;
    });
    if (this.strands) this.strands.visible = !!strands;
    for (const r of this.ropes) r.mesh.visible = true;
    if (this.edge) this.edge.visible = true;
    this.aim(this.view);
    return out;
  }

  private who(d: Uint8Array, i: number): Structure | null {
    if (!d[i + 3]) return null;
    const piece = d[i]! + (d[i + 1]! & 7) * 256 - 1;
    const pack = ORDER[d[i + 1]! >> 3]!;
    const p = this.loaded.get(pack)?.pieces[piece];
    return p ? drawn[p[0]]! : null;
  }

  /** The structure under a finger. If it just misses, the nearest one within a few pixels. */
  pick(x: number, y: number, reach = 9, only: (s: Structure) => boolean = () => true): Structure | null {
    const w = reach * 2 + 1;
    const d = this.read(x - reach, y - reach, w, w, 1);
    let best: Structure | null = null;
    let near = Infinity;
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const dist = (i - reach) ** 2 + (j - reach) ** 2;
        if (dist >= near || dist > reach * reach) continue;
        const s = this.who(d, (j * w + i) * 4);
        if (s && only(s)) [best, near] = [s, dist];
      }
    return best;
  }

  /** The named part under a finger, by its number, or the nearest one within a few pixels. */
  pickPart(x: number, y: number, reach = 12): number | null {
    const w = reach * 2 + 1;
    const d = this.read(x - reach, y - reach, w, w, 1);
    let [best, near]: [number | null, number] = [null, Infinity];
    for (let j = 0; j < w; j++)
      for (let i = 0; i < w; i++) {
        const dist = (i - reach) ** 2 + (j - reach) ** 2;
        const part = (d[(j * w + i) * 4 + 2]! >> 1) - 1;
        if (part >= 0 && dist < near && dist <= reach * reach) [best, near] = [part, dist];
      }
    return best;
  }

  /** Every structure that can be seen, with a point well inside the largest patch of it. Labels point here, so they can't miss. */
  spots(): Spot[] {
    const scale = Math.min(1, 260 / Math.max(this.width, this.height));
    return this.middles(this.read(0, 0, this.width, this.height, scale), scale).spots;
  }
  /** The same without making the page wait for the graphics chip, and a way to ask what's at a point. */
  async spotsSoon(detail = 260): Promise<{ spots: Spot[]; /** The same for the named parts, by number. */ parts: (Spot & { part: number })[]; near: (x: number, y: number, s: Structure | undefined) => boolean }> {
    const scale = Math.min(1, detail / Math.max(this.width, this.height));
    const out = this.trace(0, 0, this.width, this.height, scale);
    const [w, h] = [this.target.width, this.target.height];
    await this.renderer.readRenderTargetPixelsAsync(this.target, 0, 0, w, h, out);
    const near = (x: number, y: number, s: Structure | undefined) => {
      const [i, j] = [Math.floor(x * scale), h - 1 - Math.floor(y * scale)];
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (i + a >= 0 && i + a < w && j + b >= 0 && j + b < h && this.who(out, ((j + b) * w + i + a) * 4) === s) return true;
      return false;
    };
    return { ...this.middles(out, scale), near };
  }
  /** A picture of what's showing now, for when the 3D is needed somewhere else on the page. */
  picture() {
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL();
  }
  /** Nothing is moving, and nothing is about to. */
  get still() {
    return !this.frame;
  }
  private middles(d: Uint8Array, scale: number) {
    const parts = this.painted ? this.deepest((i) => (d[i + 2]! >> 1 ? String((d[i + 2]! >> 1) - 1) : null), scale).map((p) => ({ ...p, part: Number(p.id) })) : [];
    return { spots: this.deepest((i) => this.who(d, i)?.id ?? null, scale), parts };
  }
  private deepest(who: (i: number) => string | null, scale: number): Spot[] {
    const [w, h] = [Math.max(1, Math.round(this.width * scale)), Math.max(1, Math.round(this.height * scale))];
    const ids = new Int32Array(w * h).fill(-1);
    const names: string[] = [];
    const seen = new Map<string, number>();
    for (let i = 0; i < w * h; i++) {
      const s = who(i * 4);
      if (s === null) continue;
      let n = seen.get(s);
      if (n === undefined) {
        seen.set(s, (n = names.length));
        names.push(s);
      }
      ids[i] = n;
    }
    // How far each pixel is from the edge of its own structure, in two sweeps. The deepest one is the best place to point.
    const deep = new Uint16Array(w * h);
    const at = (x: number, y: number, id: number) => (x < 0 || y < 0 || x >= w || y >= h || ids[y * w + x] !== id ? 0 : deep[y * w + x]!);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const id = ids[y * w + x]!;
      if (id >= 0) deep[y * w + x] = 1 + Math.min(at(x - 1, y, id), at(x, y - 1, id), at(x - 1, y - 1, id), at(x + 1, y - 1, id));
    }
    const best = names.map(() => ({ d: 0, i: 0, n: 0, off: 0 }));
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      const id = ids[i]!;
      if (id < 0) continue;
      deep[i] = Math.min(deep[i]!, 1 + Math.min(at(x + 1, y, id), at(x, y + 1, id), at(x + 1, y + 1, id), at(x - 1, y + 1, id)));
      const b = best[id]!;
      b.n++;
      const off = (x - w / 2) ** 2 + (y - h / 2) ** 2;
      // Something thin is equally deep all along, so the point nearest the middle wins.
      if (deep[i]! > b.d || (deep[i] === b.d && off < b.off)) [b.d, b.i, b.off] = [deep[i]!, i, off];
    }
    // The picture was read from the bottom up.
    return best.map((b, n) => ({ id: names[n]!, x: ((b.i % w) + 0.5) / scale, y: this.height - (Math.floor(b.i / w) + 0.5) / scale, size: b.n / (w * h) }));
  }

  /* ---------- hands and keys ---------- */

  onTap: (x: number, y: number) => void = () => {};
  private listeners: [string, (e: never) => void][] = [];
  private touch() {
    const down = new Map<number, Vector2>();
    let moved = 0;
    let when = 0;
    let last = 0;
    const on = <K extends keyof HTMLElementEventMap>(name: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      this.canvas.addEventListener(name, fn, { passive: false });
      this.listeners.push([name, fn as (e: never) => void]);
    };
    const local = (e: { clientX: number; clientY: number }) => {
      const b = this.canvas.getBoundingClientRect();
      return new Vector2(e.clientX - b.x, e.clientY - b.y);
    };
    on("pointerdown", (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      down.set(e.pointerId, local(e));
      if (down.size === 1) [moved, when] = [0, e.timeStamp];
      else moved = 99;
      this.spin = { az: 0, el: 0 };
    });
    on("pointermove", (e) => {
      const was = down.get(e.pointerId);
      const p = local(e);
      if (!was) return;
      const [dx, dy] = [p.x - was.x, p.y - was.y];
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 7) return;
      if (down.size === 1) {
        if (e.shiftKey || e.buttons === 2) this.pan(dx, dy);
        else {
          this.turn(-dx * 0.42, dy * 0.34);
          const dt = Math.max(8, e.timeStamp - last) / 1000;
          this.spin = this.reduced ? { az: 0, el: 0 } : { az: (-dx * 0.42) / dt / 2 + this.spin.az / 2, el: 0 };
        }
      } else if (down.size === 2) {
        const other = [...down].find(([id]) => id !== e.pointerId)![1];
        const mid = p.clone().add(other).multiplyScalar(0.5);
        this.zoom(was.distanceTo(other) / Math.max(20, p.distanceTo(other)), mid.x, mid.y);
        this.pan(dx / 2, dy / 2);
      }
      last = e.timeStamp;
      down.set(e.pointerId, p);
    });
    // Acted on at the click that follows, or the page could change in between and the click land on something new.
    let tapped: Vector2 | null = null;
    on("click", () => {
      if (tapped) this.onTap(tapped.x, tapped.y);
      tapped = null;
    });
    const up = (e: PointerEvent) => {
      const p = down.get(e.pointerId);
      down.delete(e.pointerId);
      if (!p) return;
      if (e.timeStamp - last > 60) this.spin = { az: 0, el: 0 };
      tapped = e.type === "pointerup" && moved < 7 && e.timeStamp - when < 600 && !down.size ? p : null;
      this.wake();
    };
    on("pointerup", up);
    on("pointercancel", up);
    on("contextmenu", (e) => e.preventDefault());
    on("wheel", (e) => {
      if (this.inPage && !e.ctrlKey) return;
      e.preventDefault();
      const p = local(e);
      this.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0035)), p.x, p.y);
    });
  }

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.frame);
    for (const [n, fn] of this.listeners) this.canvas.removeEventListener(n, fn as EventListener);
    this.dropStrands();
    this.tendons([]);
    this.ledge(null);
    for (const m of this.parts.children as Mesh[]) {
      m.geometry.dispose();
      (m.material as ShaderMaterial).dispose();
      (m.userData.pick as ShaderMaterial | null)?.dispose();
    }
    for (const s of this.state.values()) {
      s.texture.dispose();
      s.table.dispose();
    }
    this.target.dispose();
    this.renderer.dispose();
  }
}

interface Strand {
  a: Vector3;
  ra: number;
  b: Vector3;
  rb: number;
  via: { p: Vector3; rig: number }[];
  rest: number;
  /** How far each point on the belly may stand off the straight line, as a share of its length. */
  bulge: number[];
}

/** Colours are mixed as they'll be seen, so they skip three.js's conversion. */
function rgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const c = new Color();
  c.r = ((n >> 16) & 255) / 255;
  c.g = ((n >> 8) & 255) / 255;
  c.b = (n & 255) / 255;
  return c;
}
