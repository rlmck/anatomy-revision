import hand from "./hand.json";

/**
 * Which part of the hand a point on its skin belongs to. The finger bones' joints were measured from the model, so a
 * tap goes to the nearest bone, how far along it, and which way round. All for the right hand: the left is its mirror image.
 */
export type Face = "palm" | "back" | "side";
export interface Spot {
  /** 1 is the thumb. 0 is the wrist, or anywhere no one finger is nearest. */
  digit: number;
  part: string;
  face: Face;
}
type P3 = readonly [number, number, number];
interface Finger {
  finger: number;
  joints: { at: P3; across: P3 }[];
  tip: P3;
  base: P3;
}
const FINGERS = hand.fingers as unknown as Finger[];

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => add([0, 0, 0], a, 1 / Math.hypot(...a));

/** The nearest point on a bone, how far along it that is, and how far off. */
function along(p: P3, a: P3, b: P3) {
  const d = sub(b, a);
  const t = Math.min(1, Math.max(0, dot(sub(p, a), d) / dot(d, d)));
  const at = add(a, d, t);
  return { t, off: sub(p, at), far: Math.hypot(...sub(p, at)), long: Math.hypot(...d), way: unit(d) };
}
/** Out of the palm side of a bone, given the way along it and the way across it. */
const palmward = (way: P3, across: P3) => unit(cross(way, across));

/** The wrist is the last stretch of the forearm and the small bones, in metres up from the ground. Those bones are easier to feel at the back, where it reaches lower. */
const WRIST = { top: 0.879, bottom: 0.842, bottomBack: 0.833, middle: -0.2605, wide: 0.0095, front: 0.0165 };

export function spotAt(p: P3): Spot {
  const near = FINGERS.flatMap((f) => {
    const knots = [f.base, ...f.joints.map((j) => j.at), f.tip];
    return knots.slice(1).map((b, bone) => {
      const across = (f.joints[Math.max(0, bone - 1)] ?? f.joints[0]!).across;
      return { f, bone, across, ...along(p, knots[bone]!, b) };
    });
  }).sort((a, b) => a.far - b.far)[0]!;
  const { f, bone, t, long, off, way, across } = near;
  const face = (n: P3, x: P3): Face => {
    const [up, over] = [dot(off, n), Math.abs(dot(off, x))];
    return Math.abs(up) < over * 0.62 ? "side" : up > 0 ? "palm" : "back";
  };
  const n = palmward(way, across);
  const thumb = f.finger === 1;
  if (!bone) {
    const bottom = p[2] < WRIST.front ? WRIST.bottomBack : WRIST.bottom;
    if (p[1] > bottom) return thumb && t > 0.06 && p[1] < bottom + 0.012 ? { digit: 1, part: "t-base", face: face(n, across) } : wristAt(p);
    if (thumb) {
      if (t > 0.78) return { digit: 1, part: "t-mcp", face: face(n, across) };
      const side = face(n, across);
      return t < 0.2 || side !== "palm" ? { digit: 1, part: "t-base", face: side } : { digit: 1, part: "palm-thumb", face: "palm" };
    }
    const fore = p[2] > add(f.base, sub(f.joints[0]!.at, f.base), t)[2];
    if ((1 - t) * long < 0.011) return { digit: f.finger, part: "mcp", face: f.finger === 2 || f.finger === 5 ? face(n, across) : fore ? "palm" : "back" };
    if (!fore) return { digit: f.finger, part: "hand", face: "back" };
    return { digit: f.finger, part: f.finger === 5 || (f.finger === 4 && t < 0.3) ? "palm-little" : f.finger === 2 && t < 0.45 ? "palm-thumb" : "palm-mid", face: "palm" };
  }
  const [from, to] = [t * long, (1 - t) * long];
  const names = thumb ? ["t-mcp", "t-prox", "t-ip", "t-tip"] : bone === 1 ? ["mcp", "prox", "pip", ""] : bone === 2 ? ["pip", "mid", "dip", ""] : ["dip", "tip", "tip", ""];
  // How near a joint counts as on it. The end joints are small.
  const reach = bone === 1 ? 0.0095 : bone === 2 ? 0.0065 : 0.0045;
  if (thumb && bone === 2) return { digit: 1, part: from < 0.006 ? "t-ip" : "t-tip", face: face(n, across) };
  const part = from < reach ? names[0]! : to < (bone === 1 ? 0.0085 : 0.0055) ? names[2]! : names[1]!;
  return { digit: f.finger, part, face: face(n, across) };
}

function wristAt(p: P3): Spot {
  // The forearm leans, so its middle moves in a little as it goes up.
  const x = p[0] - (WRIST.middle + (p[1] - WRIST.bottom) * 0.12);
  const z = p[2] - (WRIST.front - Math.max(0, p[1] - 0.86) * 0.33);
  const face: Face = Math.abs(z) < 0.0065 && Math.abs(x) > 0.014 ? "side" : z > 0 ? "palm" : "back";
  if (p[1] > WRIST.top) return { digit: 0, part: "forearm", face };
  return { digit: 0, part: x < -WRIST.wide ? "wrist-thumb" : x > WRIST.wide ? "wrist-little" : "wrist-mid", face };
}

/** Roughly where a part is on the skin, for looking at one that was picked by name. */
export function pointOf({ digit, part, face }: Spot): P3 {
  const f = FINGERS[digit - 1];
  const [j, bone] = f ? ({ mcp: [0, 0.1], prox: [0, 0.4], pip: [1, 0], mid: [1, 0.5], dip: [2, 0], tip: [2, 0.7], "t-mcp": [0, 0], "t-prox": [0, 0.5], "t-ip": [1, 0], "t-tip": [1, 0.7] } as Record<string, [number, number]>)[part] ?? [-1, 0] : [-1, 0];
  if (f && j >= 0) {
    const at = f.joints[j]!;
    const next = f.joints[j + 1]?.at ?? f.tip;
    const d = sub(next, at.at);
    const out = palmward(unit(d), at.across);
    return add(add(at.at, d, bone), face === "side" ? unit(at.across) : out, face === "back" ? -0.008 : 0.008);
  }
  if (f && part === "t-base") {
    const [a, d] = [f.base, sub(f.joints[0]!.at, f.base)];
    const { across } = f.joints[0]!;
    // The side that can be touched is the one away from the fingers.
    return add(add(a, d, 0.24), face === "side" ? unit(across) : palmward(unit(d), across), face === "palm" ? 0.012 : face === "back" ? -0.012 : across[0] < 0 ? 0.013 : -0.013);
  }
  const z = face === "palm" ? 0.045 : face === "back" ? -0.005 : 0.018;
  if (f && part === "hand") return [(f.base[0] + f.joints[0]!.at[0]) / 2, 0.805, 0.012];
  const at: Record<string, P3> = { "palm-thumb": [-0.289, 0.825, 0.05], "palm-mid": [-0.265, 0.8, 0.045], "palm-little": [-0.242, 0.818, 0.045], "wrist-thumb": [-0.278, 0.858, z], "wrist-mid": [-0.26, 0.858, z], "wrist-little": [-0.241, 0.858, z], forearm: [-0.257, 0.9, z] };
  return at[part] ?? [-0.265, 0.8, 0.03];
}
/** Which way the skin there faces, so that a spot round the back isn't drawn as if it were in front. */
export function facing(p: P3): P3 {
  const near = FINGERS.flatMap((f) => [f.base, ...f.joints.map((j) => j.at), f.tip].slice(1).map((b, i) => along(p, [f.base, ...f.joints.map((j) => j.at), f.tip][i]!, b))).sort((a, b) => a.far - b.far)[0]!;
  return p[1] > WRIST.bottom ? unit([p[0] - WRIST.middle, 0, p[2] - WRIST.front]) : unit(near.off);
}
