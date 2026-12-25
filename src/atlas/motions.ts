import { mixPose, type Pose } from "./moves";

/** A movement shown inside a guide: a still picture until it's asked for, then the 3D skeleton doing it. */
export interface Motion {
  view: { at: [number, number, number]; r: number; az: number; el: number };
  from: Pose;
  to: Pose;
  /** What each end of the slider is called. */
  ends: [from: string, to: string];
  /** Muscles drawn as strands. */
  pull?: readonly string[];
  /** Muscles drawn whole, because they bend with the spine. */
  whole?: readonly string[];
  /** Both sides move, so a still foot doesn't show behind a moving one. */
  both?: boolean;
  /** Poses on the way from one end to the other, evenly spaced. */
  through?: readonly Pose[];
  /** Only the bones of the forearm and hand, for looking at them from the side. */
  alone?: boolean;
  /** Fingers pointing up, the way you see your own hand. */
  over?: boolean;
  /** Parts of the hand's own file to show as well, such as its pulleys, by the start of their id. */
  hand?: readonly string[];
  /** Fingers to draw the long flexor tendon of, and pulleys that aren't holding it. */
  tendons?: readonly number[];
  without?: readonly string[];
  /** Runs round and round instead of there and back. */
  loop?: boolean;
  /** The cards at each end, which use the still picture of that end. */
  cards?: [from: string | null, to: string | null];
}
const V = (at: [number, number, number], r: number, az = 0, el = 0) => ({ at, r, az, el });
const raise: Pose = { shoulderZ: -62, scapulaTurn: -30 };
const behind = V([-0.17, 1.36, -0.03], 0.27, 180);
const RAISE = { view: behind, from: {}, to: raise, ends: ["Arm down", "Arm raised"] as [string, string] };

/** The model's fingers rest a little bent, so a straight finger is bent back from there. */
const FLAT: Pose = { mcp: -12, pip: -15, dip: -15, thumbIp: -4 };
const fingers = (mcp: number, pip: number, dip: number, more: Pose = {}): Pose => ({ mcp: FLAT.mcp! + mcp, pip: FLAT.pip! + pip, dip: FLAT.dip! + dip, ...more });
const RINGS = ["hand:a1-", "hand:a2-", "hand:a3-", "hand:a4-", "hand:a5-"] as const;
const side = V([-0.275, 0.785, 0.045], 0.095, -98);
const close = V([-0.275, 0.768, 0.05], 0.07, -98);
const wristSide = V([-0.262, 0.83, 0.02], 0.13, -80);
/** Open hand, half crimp and full crimp: middle joint about 40, 80 and 87 degrees bent, end joint bent, nearly straight and bent back 20. */
const OPEN = fingers(5, 40, 25);
const HALF = fingers(15, 78, 0);
const FULL = fingers(25, 87, -20);
const FIST = fingers(85, 98, 55, { thumb: 40, thumbMcp: 30, thumbIp: 45 });

export const MOTIONS: Record<string, Motion> = {
  "raise-1": { ...RAISE, pull: ["msk:deltoid", "msk:supraspinatus"] },
  "raise-2": { ...RAISE, pull: ["msk:supraspinatus", "msk:infraspinatus", "msk:teres-minor", "msk:subscapularis"] },
  "raise-3": { ...RAISE, view: V([-0.15, 1.34, -0.03], 0.27, 214), pull: ["msk:serratus-anterior"] },
  flexion: { view: V([-0.2, 1.17, 0.06], 0.31, -68), from: {}, to: { elbow: -120 }, ends: ["Extension", "Flexion"], cards: ["found:extension", "found:flexion"] },
  abduction: { view: V([-0.24, 1.27, 0], 0.4), from: { shoulderZ: 0 }, to: { shoulderZ: -75 }, ends: ["Adduction", "Abduction"], cards: ["found:adduction", "found:abduction"] },
  rotation: { view: V([-0.16, 1.22, 0.08], 0.32, -18, 34), from: { elbow: -90, shoulderY: 55 }, to: { elbow: -90, shoulderY: -50 }, ends: ["Medial rotation", "Lateral rotation"], cards: ["found:medial-rotation", "found:lateral-rotation"] },
  pronation: { view: V([-0.245, 0.93, 0.01], 0.2), from: {}, to: { forearm: 155 }, ends: ["Supination", "Pronation"], alone: true, cards: ["found:supination", "found:pronation"] },
  dorsiflexion: { view: V([-0.078, 0.1, 0.02], 0.16, -90), from: { ankle: 38 }, to: { ankle: -18 }, ends: ["Plantarflexion", "Dorsiflexion"], both: true, cards: ["found:plantarflexion", "found:dorsiflexion"] },
  inversion: { view: V([-0.078, 0.09, 0.02], 0.15, 4), from: { subtalar: -18 }, to: { subtalar: 28 }, ends: ["Eversion", "Inversion"], cards: ["found:eversion", "found:inversion"] },
  elevation: { view: V([-0.09, 1.36, -0.03], 0.23, 180), from: { scapulaY: -8 }, to: { scapulaY: 34 }, ends: ["Depression", "Elevation"], cards: ["found:depression", "found:elevation"] },
  protraction: { view: V([-0.07, 1.36, 0], 0.23, 205, 30), from: { scapulaSlide: -9 }, to: { scapulaSlide: 15 }, ends: ["Retraction", "Protraction"], cards: ["found:retraction", "found:protraction"] },
  "shoulder-blade-turn": { view: V([-0.13, 1.33, -0.03], 0.26, 180), from: {}, to: { shoulderZ: -62, scapulaTurn: -32 }, ends: ["Downward rotation", "Upward rotation"], cards: ["found:downward-rotation", "found:upward-rotation"] },
  "wrist-tilt": { view: V([-0.262, 0.815, 0.02], 0.138), from: { wristZ: 32 }, to: { wristZ: -20 }, ends: ["Ulnar deviation", "Radial deviation"], alone: true, over: true, cards: ["found:ulnar-deviation", "found:radial-deviation"] },
  "wrist-bend": { view: wristSide, from: { wrist: 55 }, to: { wrist: -60 }, ends: ["Extension", "Flexion"], alone: true, over: true },
  fist: { view: side, from: FLAT, to: FIST, ends: ["Straight", "Fist"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  "thumb-bend": { view: V([-0.29, 0.8, 0.04], 0.09, -35), from: { thumbMcp: -12, thumbIp: -20 }, to: { thumbMcp: 45, thumbIp: 65 }, ends: ["Straight", "Bent"], alone: true, over: true },
  "finger-spread": { view: V([-0.27, 0.775, 0.04], 0.1, 0), from: { ...FLAT, spread: -3 }, to: { ...FLAT, spread: 13 }, ends: ["Together", "Spread"], alone: true, over: true },
  "table-top": { view: side, from: FLAT, to: fingers(82, 5, 5), ends: ["Straight", "Table top"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  "tendon-glides": { view: side, from: FLAT, through: [fingers(0, 95, 55), FLAT, FIST, FLAT, fingers(82, 5, 5), FLAT], to: fingers(82, 98, 5), ends: ["Straight", "Flat fist"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  grips: { view: close, from: OPEN, through: [HALF], to: FULL, ends: ["Open hand", "Full crimp"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  bowstring: { view: close, from: FLAT, to: HALF, ends: ["Straight", "Bent"], alone: true, over: true, tendons: [2], without: ["a2", "a3", "a4"], hand: ["hand:a1-2", "hand:a5-2"] },
  "tip-drop": { view: close, from: FLAT, to: { ...FLAT, dip2: 45 }, ends: ["Straight", "Tip drops"], alone: true, over: true },
  "middle-joint-drop": { view: close, from: FLAT, to: { ...FLAT, pip2: 55, dip2: -25 }, ends: ["Straight", "Middle joint drops"], alone: true, over: true },
  "thumb-tuck": { view: V([-0.275, 0.815, 0.03], 0.13, -35), from: { ...FIST, wristZ: 0 }, to: { ...FIST, wristZ: 30 }, ends: ["Fist round the thumb", "Tilted to the little finger"], alone: true, over: true },
  "lateral-flexion": { view: V([-0.04, 1.27, 0], 0.5), from: {}, to: { spineZ: 26 }, ends: ["Upright", "Lateral flexion"], cards: [null, "found:lateral-flexion"] },
  opposition: { view: V([-0.262, 0.8, 0.03], 0.12, 12), from: {}, to: { thumb: 75 }, ends: ["Thumb out", "Opposition"], alone: true, over: true, cards: [null, "found:opposition"] },
  circumduction: { view: V([-0.3, 1.14, 0.12], 0.55, -10, 8), from: { shoulderZ: -38, shoulderX: -14 }, to: { shoulderZ: 28, shoulderX: 30 }, ends: ["Start of the circle", "Back round"], loop: true, cards: [null, "found:circumduction"] },
  curl: { view: V([-0.19, 1.2, 0.07], 0.29, -62), from: { elbow: -15 }, to: { elbow: -118 }, ends: ["Biceps long", "Biceps short"], pull: ["msk:biceps-brachii"] },
  "knee-line": { view: V([-0.075, 0.46, -0.02], 0.36), from: { kneeZ: 12 }, to: { kneeZ: -12 }, ends: ["Varus", "Valgus"], cards: ["found:varus", "found:valgus"] },
  straighten: { view: V([-0.08, 0.6, 0.16], 0.36, -78), from: { hipX: -72, knee: 90 }, to: { hipX: -72, knee: 2 }, ends: ["Knee bent", "Knee straight"], pull: ["msk:rectus-femoris", "s:vastus-lateralis", "s:vastus-medialis"] },
  "bend-knee": { view: V([-0.08, 0.6, -0.08], 0.42, -90), from: {}, to: { knee: 95 }, ends: ["Knee straight", "Knee bent"], pull: ["msk:biceps-femoris", "msk:semitendinosus", "msk:semimembranosus"] },
  "hip-lift": { view: V([-0.13, 0.76, 0], 0.4), from: {}, to: { hipZ: -32 }, ends: ["Leg in", "Abduction"], pull: ["msk:gluteus-medius", "msk:gluteus-minimus"] },
  tiptoe: { view: V([-0.078, 0.2, 0], 0.26, -100), from: { ankle: -8 }, to: { ankle: 36 }, ends: ["Foot up", "Foot pointed"], pull: ["msk:gastrocnemius", "msk:soleus"] },
  "lift-foot": { view: V([-0.078, 0.2, 0.01], 0.26, -60), from: { ankle: 24 }, to: { ankle: -18 }, ends: ["Foot pointed", "Foot up"], pull: ["msk:tibialis-anterior"] },
  "turn-palm": { view: V([-0.21, 1.1, 0.03], 0.32, -20), from: { elbow: -80, forearm: 150 }, to: { elbow: -80 }, ends: ["Palm down", "Palm up"], pull: ["msk:supinator", "msk:biceps-brachii"] },
  "stand-tall": { view: V([0, 1.2, 0.08], 0.5, -84), from: { spineX: 52 }, to: { spineX: 0 }, ends: ["Bent forwards", "Upright"], whole: ["s:iliocostalis", "s:longissimus", "s:spinalis"] },
};

const ease = (x: number) => x * x * (3 - 2 * x);
const TURN = Math.PI * 2;
/** The pose part way through, from 0 to 1. */
export function poseAt(m: Motion, k: number): Pose {
  if (m.loop) return { shoulderZ: m.from.shoulderZ! + m.to.shoulderZ! * Math.cos(k * TURN), shoulderX: m.from.shoulderX! - m.to.shoulderX! * Math.sin(k * TURN) };
  const stops = [m.from, ...(m.through ?? []), m.to];
  const n = Math.min(stops.length - 2, Math.floor(k * (stops.length - 1)));
  return mixPose(stops[n]!, stops[n + 1]!, stops.length > 2 ? ease(k * (stops.length - 1) - n) : k);
}
