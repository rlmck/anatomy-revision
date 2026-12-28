import { Matrix4, Quaternion, Vector3 } from "three";
import hand from "./hand.json";

/**
 * How the skeleton moves when a muscle's action is played. Each joint's centre was measured from the model: the
 * shoulder and hip are the centres of spheres fitted to the heads of the humerus and femur, and the others lie on the
 * line between the two bumps of bone the joint turns about. All for the right side: the left is its mirror image.
 */
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const SHOULDER = V(-0.17, 1.3828, -0.0266);
const ELBOW = V(-0.2164, 1.1113, -0.04);
const FOREARM_TOP = V(-0.2376, 1.0904, -0.0277);
const FOREARM_END = V(-0.2461, 0.8617, 0.0131);
/** The middle of the head of the capitate. The ball of the lunate that sits in the radius is centred on the same line across. */
const WRIST = V(-0.262, 0.8485, 0.019);
/** Between the trapezium and the thumb's metacarpal. */
const THUMB = V(-0.2835, 0.8445, 0.0275);
/** Straight out of the palm, from a plane through both ends of the four finger metacarpals. */
const PALM = V(-0.0819, 0.3311, 0.94).normalize();
const HIP = V(-0.0837, 0.8604, -0.0049);
const KNEE = V(-0.0745, 0.4516, -0.0363);
const ANKLE = V(-0.0772, 0.0793, -0.0434);
const SUBTALAR = V(-0.078, 0.055, -0.043);
const SCAPULA = V(-0.1215, 1.3701, -0.0603);
const CHEST = V(0, 1.35, -0.02);
const OUTWARD = V(-0.55, 0, -0.84);
const COLLAR = V(-0.0113, 1.3952, 0.0316);
const COLLAR_END = V(-0.1543, 1.4202, -0.0346);

/** Every finger at once, or one of them, counting the thumb as 1. Both add up. They bend further from how the model rests. */
type FingerJoint = `${"mcp" | "pip" | "dip"}${"" | 2 | 3 | 4 | 5}`;
export type Joint = "scapulaY" | "scapulaTurn" | "scapulaSlide" | "shoulderX" | "shoulderY" | "shoulderZ" | "elbow" | "forearm" | "wrist" | "wristZ" | "thumbFlex" | "thumbOut" | "thumbTurn" | "thumbMcp" | "thumbIp" | `spread${"" | 2 | 3 | 4 | 5}` | FingerJoint | "hipX" | "hipY" | "hipZ" | "knee" | "kneeZ" | "ankle" | "subtalar" | "carryX" | "carryY" | "carryZ" | "spineX" | "spineY" | "spineZ";
/**
 * Degrees each joint is turned from how the model rests, except scapulaY, which is millimetres up, and the
 * three carries, which are millimetres the whole forearm is moved by, for when it's shown alone. The thumb's saddle
 * joint has three: thumbFlex takes it across the palm, thumbOut lifts it straight off the palm, and thumbTurn rolls it
 * so that its pad faces the fingers.
 */
export type Pose = Partial<Record<Joint, number>>;
/** A movement goes from one pose to another and back. */
export interface Move {
  name: string;
  from?: Pose;
  to: Pose;
  /** Where to look from, in degrees round from the front, and how far up. */
  az?: number;
  el?: number;
}

/** Rotation signs: a positive turn about x swings a hanging limb backwards, about z swings the right limb inwards, and about y turns it inwards. */
export const MOVES = {
  abductArm: { name: "Abduction", to: { shoulderZ: -56, scapulaTurn: -22 } },
  adductArm: { name: "Adduction", from: { shoulderZ: -52, scapulaTurn: -20 }, to: { shoulderZ: 0 } },
  flexArm: { name: "Flexion", to: { shoulderX: -80 }, az: -60 },
  extendArm: { name: "Extension", from: { shoulderX: -45 }, to: { shoulderX: 35 }, az: -70 },
  medialArm: { name: "Medial rotation", from: { elbow: -90, shoulderY: -35 }, to: { elbow: -90, shoulderY: 60 }, az: -25, el: 30 },
  lateralArm: { name: "Lateral rotation", from: { elbow: -90, shoulderY: 35 }, to: { elbow: -90, shoulderY: -50 }, az: -25, el: 30 },
  elevateScapula: { name: "Elevation", to: { scapulaY: 34 }, az: 180 },
  depressScapula: { name: "Depression", from: { scapulaY: 30 }, to: { scapulaY: -8 }, az: 180 },
  retractScapula: { name: "Retraction", from: { scapulaSlide: 10 }, to: { scapulaSlide: -9 }, az: 180 },
  protractScapula: { name: "Protraction", from: { scapulaSlide: -4 }, to: { scapulaSlide: 14 }, az: -120 },
  turnScapulaUp: { name: "Upward rotation", to: { scapulaTurn: -32, shoulderZ: -55 }, az: 180 },
  flexElbow: { name: "Elbow flexion", to: { elbow: -110 }, az: -55 },
  extendElbow: { name: "Elbow extension", from: { elbow: -105 }, to: { elbow: 0 }, az: -110 },
  supinate: { name: "Supination", from: { forearm: 150 }, to: { forearm: 0 } },
  pronate: { name: "Pronation", to: { forearm: 150 } },
  thumbUp: { name: "To thumb up", from: { forearm: 150, elbow: -80 }, to: { forearm: 75, elbow: -80 }, az: -40 },
  flexWrist: { name: "Wrist flexion", to: { wrist: -55 }, az: -65 },
  extendWrist: { name: "Wrist extension", from: { wrist: -20 }, to: { wrist: 50 }, az: -65 },
  opposeThumb: { name: "Opposition", to: { thumbFlex: 45.2, thumbOut: 30.4, thumbTurn: 35.4, thumbMcp: 18.8 } },
  flexHip: { name: "Hip flexion", to: { hipX: -80, knee: 70 }, az: -65 },
  extendHip: { name: "Hip extension", from: { hipX: -50 }, to: { hipX: 15 }, az: -100 },
  abductHip: { name: "Hip abduction", to: { hipZ: -35 } },
  adductHip: { name: "Hip adduction", from: { hipZ: -35 }, to: { hipZ: 4 } },
  medialHip: { name: "Medial rotation", from: { hipX: -85, knee: 85, hipY: 0 }, to: { hipX: -85, knee: 85, hipY: 32 }, az: -20 },
  lateralHip: { name: "Lateral rotation", from: { hipX: -85, knee: 85, hipY: 0 }, to: { hipX: -85, knee: 85, hipY: -36 }, az: -20 },
  flexKnee: { name: "Knee flexion", to: { knee: 100 }, az: -90 },
  extendKnee: { name: "Knee extension", from: { hipX: -60, knee: 85 }, to: { hipX: -60, knee: 0 }, az: -75 },
  dorsiflex: { name: "Dorsiflexion", from: { ankle: 15 }, to: { ankle: -18 }, az: -90 },
  plantarflex: { name: "Plantarflexion", from: { ankle: -5 }, to: { ankle: 38 }, az: -90 },
  invert: { name: "Inversion", to: { subtalar: 28 }, az: 5 },
  evert: { name: "Eversion", from: { subtalar: 5 }, to: { subtalar: -18 }, az: 5 },
  flexTrunk: { name: "Trunk flexion", to: { spineX: 55, shoulderX: -50 }, az: -80 },
  extendTrunk: { name: "Trunk extension", from: { spineX: 50, shoulderX: -46 }, to: { spineX: -14, shoulderX: 10 }, az: -100 },
  bendTrunk: { name: "Lateral flexion", to: { spineZ: 26 } },
  turnTrunkAway: { name: "Rotation to the opposite side", to: { spineY: 34 } },
  turnTrunkSame: { name: "Rotation to the same side", to: { spineY: -34 } },
} satisfies Record<string, Move>;
export type MoveName = keyof typeof MOVES;

/** The numbers pack.mjs gives to bones that move together. */
export const RIG = { still: 0, scapula: 1, humerus: 2, ulna: 3, radius: 4, hand: 5, femur: 6, shank: 7, talus: 8, foot: 9, spine: 10, thumb: 11, clavicle: 12, thumbFirst: 25, thumbLast: 26, scaphoid: 27, lunate: 28, triquetrum: 29 } as const;
/** The bones of the index finger are 13 to 15 from the knuckle out, the middle finger's are 16 to 18, and so on. The thumb has two. */
export const rigOfFinger = (finger: number, bone: number) => (finger === 1 ? 25 : 13 + (finger - 2) * 3) + bone;
export const RIGS = 30;
/** Bones the packed file counts with the hand, that move by themselves at the wrist. The pisiform rides on the triquetrum. */
export const ROW: Record<string, number> = { "msk:scaphoid": RIG.scaphoid, "msk:lunate": RIG.lunate, "msk:triquetrum": RIG.triquetrum, "msk:pisiform": RIG.triquetrum };
/** Which group each one hangs from. */
const HANGS: Record<number, number> = { 1: 10, 12: 10, 2: 1, 3: 2, 4: 3, 5: 4, 11: 5, 6: 0, 7: 6, 8: 7, 9: 8, 10: 0, 25: 11, 26: 25, 27: 4, 28: 4, 29: 4, ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [13 + i, i % 3 ? 12 + i : 5])) };
/** Every group of bones a muscle passes on its way from one to another. */
export function between(a: number, b: number): Set<number> {
  const up = (r: number) => {
    const out = [r];
    while (r in HANGS) out.push((r = HANGS[r]!));
    return out;
  };
  const [x, y] = [up(a), up(b)];
  const top = x.find((r) => y.includes(r))!;
  return new Set([...x.slice(0, x.indexOf(top) + 1), ...y.slice(0, y.indexOf(top))]);
}

const rad = (d = 0) => (d * Math.PI) / 180;
const X = V(1, 0, 0);
const Y = V(0, 1, 0);
const Z = V(0, 0, 1);
const about = (at: Vector3, axis: Vector3, angle: number) =>
  new Matrix4()
    .makeTranslation(at.x, at.y, at.z)
    .multiply(new Matrix4().makeRotationAxis(axis, angle))
    .multiply(new Matrix4().makeTranslation(-at.x, -at.y, -at.z));
const chain = (...m: Matrix4[]) => m.reduce((a, b) => a.multiply(b), new Matrix4());

export const mixPose = (a: Pose, b: Pose, t: number): Pose =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, (a[k as Joint] ?? 0) * (1 - t) + (b[k as Joint] ?? 0) * t]));

interface Finger {
  finger: number;
  /** From the knuckle out: the middle of the joint, and the way across it from the thumb's side. Measured between its two side ligaments. */
  joints: { at: number[]; across: number[] }[];
}
const FINGERS = hand.fingers as unknown as Finger[];
const vec = (a: number[]) => V(a[0]!, a[1]!, a[2]!);
/** Along the thumb's metacarpal, and the way across it that lifts it off the palm. */
const SHAFT = vec(FINGERS[0]!.joints[0]!.at).sub(THUMB).normalize();
const LIFT = SHAFT.clone().cross(PALM).normalize();

/** Where every group of bones goes for a pose. */
export function rigs(p: Pose): Matrix4[] {
  const out = Array.from({ length: RIGS }, () => new Matrix4());
  // The rib cage isn't round, so a shoulder blade sliding along it also moves out a little, or the ribs would come through.
  const away = OUTWARD.clone().multiplyScalar(Math.abs(p.scapulaSlide ?? 0) * 0.0008);
  const scapula = chain(new Matrix4().makeTranslation(away.x, (p.scapulaY ?? 0) / 1000, away.z), about(CHEST, Y, rad(p.scapulaSlide)), about(SCAPULA, Z, rad(p.scapulaTurn)));
  // The collarbone stays joined at both ends: it turns about the breastbone to follow the shoulder blade.
  const from = COLLAR_END.clone().sub(COLLAR).normalize();
  const to = COLLAR_END.clone().applyMatrix4(scapula).sub(COLLAR).normalize();
  const clavicle = chain(new Matrix4().makeTranslation(COLLAR), new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(from, to)), new Matrix4().makeTranslation(COLLAR.clone().negate()));
  const humerus = chain(scapula, about(SHOULDER, Z, rad(p.shoulderZ)), about(SHOULDER, X, rad(p.shoulderX)), about(SHOULDER, ELBOW.clone().sub(SHOULDER).normalize().negate(), rad(p.shoulderY)));
  const ulna = chain(new Matrix4().makeTranslation((p.carryX ?? 0) / 1000, (p.carryY ?? 0) / 1000, (p.carryZ ?? 0) / 1000), humerus, about(ELBOW, X, rad(p.elbow)));
  const radius = chain(ulna, about(FOREARM_TOP, FOREARM_TOP.clone().sub(FOREARM_END).normalize(), rad(p.forearm)));
  const hand = chain(radius, about(WRIST, X, rad(p.wrist)), about(WRIST, Z, rad(p.wristZ)));
  const femur = chain(about(HIP, Z, rad(p.hipZ)), about(HIP, X, rad(p.hipX)), about(HIP, KNEE.clone().sub(HIP).normalize().negate(), rad(p.hipY)));
  const shank = chain(femur, about(KNEE, Z, rad(p.kneeZ)), about(KNEE, X, rad(p.knee)));
  const talus = chain(shank, about(ANKLE, X, rad(p.ankle)));
  out[RIG.scapula] = scapula;
  out[RIG.clavicle] = clavicle;
  out[RIG.humerus] = humerus;
  out[RIG.ulna] = ulna;
  out[RIG.radius] = radius;
  out[RIG.hand] = hand;
  // The wrist bends at two rows of joints. Next to the radius, the scaphoid goes about 70% as far as the hand and the lunate
  // about 45% (PMC3557539). As the hand tilts to the thumb's side they bend forwards, and to the other side back (PMC7736028).
  // The triquetrum also slides along the hamate, so it goes further with the hand.
  for (const [row, share, tilt] of [[RIG.scaphoid, 0.72, 0.4], [RIG.lunate, 0.45, 0.4], [RIG.triquetrum, 0.55, 0.65]] as const)
    out[row] = chain(radius, about(WRIST, X, rad(share * (p.wrist ?? 0) + 0.5 * (p.wristZ ?? 0))), about(WRIST, Z, rad(tilt * (p.wristZ ?? 0))));
  // The trapezium holds the axis across the palm, and the metacarpal carries the other two with it.
  out[RIG.thumb] = chain(hand, about(THUMB, PALM, rad(p.thumbFlex)), about(THUMB, LIFT, rad(p.thumbOut)), about(THUMB, SHAFT, -rad(p.thumbTurn)));
  for (const { finger, joints } of FINGERS) {
    const turn = (j: "mcp" | "pip" | "dip") => rad((p[j] ?? 0) + (p[`${j}${finger as 2}`] ?? 0));
    const bend = finger === 1 ? [rad(p.thumbMcp), rad(p.thumbIp)] : [turn("mcp"), turn("pip"), turn("dip")];
    let m = out[finger === 1 ? RIG.thumb : RIG.hand]!;
    joints.forEach(({ at, across }, k) => {
      const [c, x] = [vec(at), vec(across).normalize()];
      // Fingers spread from the middle one, so it stays where it is.
      const apart = finger > 1 && !k ? about(c, PALM, rad((finger - 3) * (p.spread ?? 0) + (p[`spread${finger as 2}`] ?? 0))) : new Matrix4();
      m = chain(m, about(c, x, -bend[k]!), apart);
      out[rigOfFinger(finger, k)] = m;
    });
  }
  out[RIG.femur] = femur;
  out[RIG.shank] = shank;
  out[RIG.talus] = talus;
  out[RIG.foot] = chain(talus, about(SUBTALAR, Z, rad(p.subtalar)));
  return out;
}

/** The bones of the arm, which hang from the trunk. */
const ARM = new Set<number>([RIG.scapula, RIG.humerus, RIG.ulna, RIG.radius, RIG.hand, RIG.thumb, RIG.clavicle, ...Array.from({ length: 14 }, (_, i) => 13 + i)]);
/** The trunk bends as a smooth curve from the top of the pelvis to the base of the neck. The shader does the same sum. */
export const SPINE = { base: 0.97, length: 0.5, z: -0.03 };
export function bend(v: Vector3, p: Pose): Vector3 {
  const s = Math.min(SPINE.length, Math.max(0, v.y - SPINE.base));
  const rest = v.y - SPINE.base - s;
  if (s <= 0) return v;
  const curve = (angle: number, off: number): [across: number, up: number] => {
    const k = angle / SPINE.length;
    const a = k * s;
    const [x, y] = Math.abs(k) < 1e-4 ? [0, s] : [(1 - Math.cos(a)) / k, Math.sin(a) / k];
    return [x + off * Math.cos(a) + rest * Math.sin(a), y - off * Math.sin(a) + rest * Math.cos(a)];
  };
  const t = (rad(p.spineY) * s) / SPINE.length;
  const [x0, z0] = [v.x * Math.cos(t) + (v.z - SPINE.z) * Math.sin(t), -v.x * Math.sin(t) + (v.z - SPINE.z) * Math.cos(t)];
  if (p.spineZ) {
    const [x, y] = curve(-rad(p.spineZ), x0);
    return v.set(x, SPINE.base + y, SPINE.z + z0);
  }
  const [z, y] = curve(rad(p.spineX), z0);
  return v.set(x0, SPINE.base + y, SPINE.z + z);
}
/** Where the shoulders go when the trunk bends. The arms go with them in one piece, because their bones don't bend. */
export function shoulders(p: Pose): Matrix4 {
  const at = V(0, 1.36, SPINE.z);
  const to = bend(at.clone(), p);
  const [x, y] = [X, Y].map((a) => bend(at.clone().addScaledVector(a, 0.01), p).sub(to).normalize()) as [Vector3, Vector3];
  // The trunk's own frame is a little skewed where it twists, and a bone can't be.
  const z = x.clone().cross(y).normalize();
  return new Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(to).multiply(new Matrix4().makeTranslation(at.clone().negate()));
}
/** Moves a point with the trunk. The legs stay where they are. */
export const lean = (v: Vector3, rig: number, p: Pose): Vector3 => (ARM.has(rig) ? v.applyMatrix4(shoulders(p)) : rig === RIG.still || rig === RIG.spine ? bend(v, p) : v);
