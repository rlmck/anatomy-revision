import { Vector3 } from "three";
import hand from "./hand.json";
import { glide } from "./beats";
import { type Joint, mixPose, type Pose, rigOfFinger, rigs } from "./moves";

/** A movement shown inside a guide: a still picture until it's asked for, then the 3D skeleton doing it. */
export interface Motion {
  view: { at: [number, number, number]; r: number; az: number; el: number };
  from: Pose;
  to: Pose;
  /** What each end of the slider is called. */
  ends: [from: string, to: string];
  /** What's half way, if it has a name of its own. */
  middle?: string;
  /** What must be said beside it, such as what has been left out. */
  note?: string;
  /** Muscles drawn as strands. */
  pull?: readonly string[];
  /** Muscles drawn whole, because they bend with the spine. */
  whole?: readonly string[];
  /** Both sides move, so a still foot doesn't show behind a moving one. */
  both?: boolean;
  /** Poses on the way from one end to the other, evenly spaced. It stops for a moment at each. */
  through?: readonly Pose[];
  /** Runs the poses together instead, each starting before the last is done. This is how much of it they share, from 0 to 1. */
  overlap?: number;
  /** Only the bones of the forearm and hand, for looking at them from the side. */
  alone?: boolean;
  /** Fingers pointing up, the way you see your own hand. */
  over?: boolean;
  /** Parts of the hand's own file to show as well, such as its pulleys, by the start of their id. */
  hand?: readonly string[];
  /** Fingers to draw the long flexor tendon of, and pulleys that aren't holding it. */
  tendons?: readonly number[];
  without?: readonly string[];
  /** Hanging from the edge of a hold, which stays still while the hand moves. */
  hold?: boolean;
  /** Runs round and round instead of there and back. */
  loop?: boolean;
  /** The cards at each end, which use the still picture of that end. */
  cards?: [from: string | null, to: string | null];
}
const V = (at: [number, number, number], r: number, az = 0, el = 0) => ({ at, r, az, el });
const raise: Pose = { shoulderZ: -62, scapulaTurn: -30 };
const behind = V([-0.17, 1.36, -0.03], 0.27, 180);
const RAISE = { view: behind, from: {}, to: raise, ends: ["Arm down", "Arm raised"] as [string, string] };

type Bent = [mcp: number, pip: number, dip: number, apart?: number];
const rest = (finger: number) => (hand.fingers as { finger: number; rest: number[] }[]).find((f) => f.finger === finger)!.rest;
/**
 * Index to little finger, each as degrees bent from straight at the knuckle, middle and end joints, and turned towards
 * the little finger's side. The model's own fingers rest a little bent, each by a different amount, so that's taken off.
 */
const fingers = (...each: [index: Bent, middle: Bent, ring: Bent, little: Bent]): Pose =>
  Object.fromEntries(each.flatMap(([mcp, pip, dip, apart = 0], i) => [[`mcp${i + 2}`, mcp - rest(i + 2)[0]!], [`pip${i + 2}`, pip - rest(i + 2)[1]!], [`dip${i + 2}`, dip - rest(i + 2)[2]!], [`spread${i + 2}`, apart]]));
/** The thumb: across the palm, off the palm and turned to face the fingers, all from rest, then its two joints from straight. */
const thumb = (across: number, off: number, turned: number, mcp: number, ip: number): Pose => ({ thumbFlex: across, thumbOut: off, thumbTurn: turned, thumbMcp: mcp - rest(1)[0]!, thumbIp: ip - rest(1)[1]! });
/** The hand rests about 7 degrees bent forwards at the wrist. */
const wrist = (back: number, little = 0): Pose => ({ wrist: back + 7, wristZ: little });
const RINGS = ["hand:a1-", "hand:a2-", "hand:a3-", "hand:a4-", "hand:a5-"] as const;
const side = V([-0.275, 0.776, 0.045], 0.106, -98);
const palm = V([-0.267, 0.783, 0.035], 0.114, -30, -6);
const wristSide = V([-0.262, 0.815, 0.045], 0.152, -80);

/*
 * Every pose below was fitted to the model's own bones: fingertips meet, neighbours lie side by side and nothing passes
 * through anything else. Where a joint's angle has been measured in people, the fit starts from that.
 */
const FLAT = { ...fingers([0, 0, 0, 9], [0, 0, 0], [0, 0, 0, -4], [0, 0, 0, -8]), ...thumb(0, 0, 0, 12, 4) };
const TOGETHER = { ...FLAT, ...fingers([0, 0, 0, 17], [0, 0, 0], [0, 0, 0, -8], [0, 0, 0, -16]) };
const APART = { ...FLAT, ...fingers([0, 0, 0, -8], [0, 0, 0], [0, 0, 0, 10], [0, 0, 0, 20]) };
const HOOK = { ...FLAT, ...fingers([0, 98, 62, 9], [0, 100, 65], [0, 100, 65, -4], [0, 98, 62, -8]) };
const FLAT_FIST = { ...FLAT, ...fingers([84, 98, 4, 7], [88, 100, 4], [90, 100, 4, -2], [88, 98, 4, -11]) };
const FINGERS_IN = { ...FLAT, ...fingers([83, 101, 61, 7], [88, 102, 66], [90, 101, 65, -2], [88, 101, 67, -11]) };
const FIST = { ...FINGERS_IN, ...thumb(11, 23, 29, 50, 39) };
const TABLE = { ...FLAT, ...fingers([80, 2, 2, 7], [84, 2, 2], [86, 2, 2, -2], [84, 2, 2, -11]) };
/** Fingers closed round a thumb that lies in the palm. */
const ROUND = { ...fingers([73, 92, 51, 9], [76, 88, 50, 1], [79, 89, 50, -2], [80, 89, 54, -10]), ...thumb(28, -2, 35, 63, 75) };
const THUMB_IN = { ...FLAT, ...thumb(28, 12, 35, 63, 60) };
/** To the tip of the little finger, and of the index finger. The lift and the turn are close to those measured (PMC6240257). */
const OPPOSED = { ...fingers([18, 25, 12, 4], [24, 30, 14], [38, 36, 16, -3], [63.8, 35.7, 11.8, -4]), ...thumb(45.2, 30.4, 35.4, 35.8, 2) };
const CIRCLE = { ...fingers([55, 55.7, 29.3, -4], [20, 26, 12], [15, 24, 12, -2], [12, 20, 10, -6]), ...thumb(14.6, 27.2, 33.5, 6.5, 20.6) };
/**
 * Four fingertips on one edge. Wrist, knuckle, middle and end joints are close to the averages measured in climbers on a
 * wall that leans back 20 degrees (PMC11048272). The elbow sets how far the forearm leans back from the hold.
 */
const OPEN = { elbow: -15.6, ...wrist(2.9, -2.4), ...fingers([19.5, 46.3, 10.7, 17.5], [8.8, 62.5, 10.6, 7.4], [20.1, 34, 16.1, -0.6], [18.5, 13.7, 21.8, -13.7]), ...thumb(0, 0, 0, 14, 8) };
const HALF = { elbow: -14.9, ...wrist(14.1, 0.4), ...fingers([24.7, 68.3, -6.7, 12.2], [16.6, 79, -13.4, 3.9], [15, 69.8, -6.3, -4.1], [16.4, 41, 13.4, -16.5]), ...thumb(0, 0, 0, 14, 8) };
const FULL = { elbow: 2.1, ...wrist(36.4, 12.4), ...fingers([70.2, 82.9, -27.8, -4.6], [55.9, 94.9, -27.8, -7.7], [44.2, 96.5, -17.2, -13.6], [40.3, 79.2, 0.1, -23.7]), ...thumb(4.7, 25, 20.3, 11.9, 60.6) };

export const MOTIONS: Record<string, Motion> = {
  "raise-1": { ...RAISE, pull: ["msk:deltoid", "msk:supraspinatus"] },
  "raise-2": { ...RAISE, pull: ["msk:supraspinatus", "msk:infraspinatus", "msk:teres-minor", "msk:subscapularis"] },
  "raise-3": { ...RAISE, view: V([-0.15, 1.34, -0.03], 0.27, 214), pull: ["msk:serratus-anterior"] },
  flexion: { view: V([-0.2, 1.17, 0.06], 0.31, -68), from: {}, to: { elbow: -120 }, ends: ["Extension", "Flexion"], cards: ["found:extension", "found:flexion"] },
  abduction: { view: V([-0.24, 1.27, 0], 0.4), from: { shoulderZ: 0 }, to: { shoulderZ: -58, scapulaTurn: -24 }, ends: ["Adduction", "Abduction"], cards: ["found:adduction", "found:abduction"] },
  rotation: { view: V([-0.16, 1.22, 0.08], 0.32, -18, 34), from: { elbow: -90, shoulderY: 55 }, to: { elbow: -90, shoulderY: -50 }, ends: ["Medial rotation", "Lateral rotation"], cards: ["found:medial-rotation", "found:lateral-rotation"] },
  pronation: { view: V([-0.245, 0.93, 0.01], 0.2), from: {}, to: { forearm: 155 }, ends: ["Supination", "Pronation"], alone: true, cards: ["found:supination", "found:pronation"] },
  dorsiflexion: { view: V([-0.078, 0.1, 0.02], 0.16, -90), from: { ankle: 38 }, to: { ankle: -18 }, ends: ["Plantarflexion", "Dorsiflexion"], both: true, cards: ["found:plantarflexion", "found:dorsiflexion"] },
  inversion: { view: V([-0.078, 0.09, 0.02], 0.15, 4), from: { subtalar: -18 }, to: { subtalar: 28 }, ends: ["Eversion", "Inversion"], cards: ["found:eversion", "found:inversion"] },
  elevation: { view: V([-0.09, 1.36, -0.03], 0.23, 180), from: { scapulaY: -8 }, to: { scapulaY: 34 }, ends: ["Depression", "Elevation"], cards: ["found:depression", "found:elevation"] },
  protraction: { view: V([-0.07, 1.36, 0], 0.23, 205, 30), from: { scapulaSlide: -9 }, to: { scapulaSlide: 15 }, ends: ["Retraction", "Protraction"], cards: ["found:retraction", "found:protraction"] },
  "shoulder-blade-turn": { view: V([-0.13, 1.33, -0.03], 0.26, 180), from: {}, to: { shoulderZ: -62, scapulaTurn: -32 }, ends: ["Downward rotation", "Upward rotation"], cards: ["found:downward-rotation", "found:upward-rotation"] },
  "wrist-tilt": { view: V([-0.262, 0.805, 0.02], 0.142), from: { ...TOGETHER, wristZ: 30 }, to: { ...TOGETHER, wristZ: -20 }, ends: ["Ulnar deviation", "Radial deviation"], alone: true, over: true, cards: ["found:ulnar-deviation", "found:radial-deviation"] },
  "wrist-bend": { view: wristSide, from: { wrist: 67 }, to: { wrist: -63 }, ends: ["Extension", "Flexion"], alone: true, over: true },
  "wrist-hang": { view: wristSide, from: {}, to: { wrist: -73 }, ends: ["Straight", "Bent forwards"], alone: true, over: true },
  fist: { view: side, from: FLAT, through: [FINGERS_IN], overlap: 0.5, to: FIST, ends: ["Straight", "Fist"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  "thumb-bend": { view: V([-0.272, 0.783, 0.04], 0.112, -22), from: { ...FLAT, ...thumb(-8, 0, 0, 0, -4) }, to: { ...FLAT, ...thumb(24, 0, 34, 55, 70) }, ends: ["Extension", "Flexion"], alone: true, over: true },
  "thumb-tip": { view: V([-0.29, 0.79, 0.045], 0.08, -40), from: { ...FLAT, ...thumb(0, 0, 0, 8, 0) }, to: { ...FLAT, ...thumb(0, 0, 0, 8, 75) }, ends: ["Straight", "Bent"], alone: true, over: true },
  "thumb-lift": { view: V([-0.27, 0.78, 0.045], 0.11, -80), from: { ...FLAT, ...thumb(12, -8, 0, 12, 4) }, to: { ...FLAT, ...thumb(12, 34, 8, 12, 4) }, ends: ["Beside the palm", "Lifted off it"], alone: true, over: true },
  "thumb-circle": { view: V([-0.27, 0.78, 0.04], 0.114, 28), from: FLAT, to: CIRCLE, ends: ["Open", "A round O"], alone: true, over: true },
  "finger-spread": { view: V([-0.27, 0.77, 0.04], 0.106, 0), from: TOGETHER, to: APART, ends: ["Together", "Spread"], alone: true, over: true },
  "table-top": { view: side, from: FLAT, to: TABLE, ends: ["Straight", "Table top"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  "tendon-glides": { view: side, from: FLAT, through: [HOOK, FLAT, FLAT_FIST, FLAT, FINGERS_IN, FLAT], to: TABLE, ends: ["Straight", "Table top"], alone: true, over: true, tendons: [2, 3, 4, 5], hand: RINGS },
  grips: { view: V([-0.27, 0.783, 0.068], 0.096, -112, 6), from: OPEN, through: [HALF], to: FULL, ends: ["Open hand", "Full crimp"], middle: "Half crimp", alone: true, over: true, hold: true, tendons: [2, 3, 4, 5], hand: RINGS },
  bowstring: { view: side, from: FLAT, to: { ...FLAT, ...fingers([28, 78, 25, 7], [30, 78, 28], [32, 78, 28, -3], [32, 74, 28, -9]) }, ends: ["Straight", "Bent"], alone: true, over: true, tendons: [2], without: ["a2", "a3", "a4"], note: "Shown with three of the five ring pulleys missing.", hand: ["hand:a1-2", "hand:a5-2"] },
  "tip-drop": { view: V([-0.285, 0.745, 0.05], 0.066, -98), from: FLAT, to: { ...FLAT, ...fingers([0, 0, 45, 9], [0, 0, 0], [0, 0, 0, -4], [0, 0, 0, -8]) }, ends: ["Straight", "Tip drops"], alone: true, over: true },
  "middle-joint-drop": { view: V([-0.285, 0.75, 0.05], 0.066, -98), from: FLAT, to: { ...FLAT, ...fingers([-5, 55, -20, 9], [0, 0, 0], [0, 0, 0, -4], [0, 0, 0, -8]) }, ends: ["Straight", "Middle joint drops"], alone: true, over: true },
  "thumb-tuck": { view: V([-0.265, 0.8, 0.03], 0.13, -28), from: FLAT, through: [THUMB_IN, ROUND], overlap: 0.35, to: { ...ROUND, wristZ: 30 }, ends: ["Open hand", "Tilted to the little finger"], alone: true, over: true },
  "lateral-flexion": { view: V([-0.04, 1.27, 0], 0.5), from: {}, to: { spineZ: 26 }, ends: ["Upright", "Lateral flexion"], cards: [null, "found:lateral-flexion"] },
  opposition: { view: palm, from: { ...FLAT, ...thumb(-8, 0, 0, 8, 4) }, to: OPPOSED, ends: ["Thumb out", "Opposition"], alone: true, over: true, cards: [null, "found:opposition"] },
  circumduction: { view: V([-0.3, 1.14, 0.12], 0.55, -10, 8), from: { shoulderZ: -38, shoulderX: -14 }, to: { shoulderZ: 28, shoulderX: 30 }, ends: ["Start of the circle", "Back round"], loop: true, cards: [null, "found:circumduction"] },
  curl: { view: V([-0.19, 1.2, 0.07], 0.29, -62), from: { elbow: -15 }, to: { elbow: -118 }, ends: ["Biceps long", "Biceps short"], pull: ["msk:biceps-brachii"] },
  "knee-line": { view: V([-0.075, 0.46, -0.02], 0.36), from: { kneeZ: 12 }, to: { kneeZ: -12 }, ends: ["Varus", "Valgus"], cards: ["found:varus", "found:valgus"] },
  straighten: { view: V([-0.08, 0.6, 0.16], 0.36, -78), from: { hipX: -72, knee: 90 }, to: { hipX: -72, knee: 2 }, ends: ["Knee flexed", "Knee extended"], pull: ["msk:rectus-femoris", "msk:vastus-lateralis", "msk:vastus-medialis"] },
  "bend-knee": { view: V([-0.08, 0.6, -0.08], 0.42, -90), from: {}, to: { knee: 95 }, ends: ["Knee extended", "Knee flexed"], pull: ["msk:biceps-femoris", "msk:semitendinosus", "msk:semimembranosus"] },
  "hip-swing": { view: V([-0.09, 0.72, 0.12], 0.46, -80), from: { hipX: 16, knee: 10, shoulderX: 38 }, to: { hipX: -112, knee: 100, shoulderX: 38 }, ends: ["Extension", "Flexion"], pull: ["s:iliacus", "s:psoas-major"] },
  "hip-turn": { view: V([-0.1, 0.72, 0.2], 0.36, -12), from: { hipX: -85, knee: 85, hipY: -34 }, to: { hipX: -85, knee: 85, hipY: 30 }, ends: ["Lateral rotation", "Medial rotation"], note: "Watch the thigh, not the foot." },
  "hip-lift": { view: V([-0.13, 0.76, 0], 0.4), from: {}, to: { hipZ: -32 }, ends: ["Leg in", "Abduction"], pull: ["msk:gluteus-medius", "msk:gluteus-minimus"] },
  tiptoe: { view: V([-0.078, 0.2, 0], 0.26, -100), from: { ankle: -8 }, to: { ankle: 36 }, ends: ["Dorsiflexion", "Plantarflexion"], pull: ["msk:gastrocnemius", "msk:soleus"] },
  "lift-foot": { view: V([-0.078, 0.2, 0.01], 0.26, -60), from: { ankle: 24 }, to: { ankle: -18 }, ends: ["Plantarflexion", "Dorsiflexion"], pull: ["msk:tibialis-anterior"] },
  "turn-palm": { view: V([-0.21, 1.1, 0.03], 0.32, -20), from: { elbow: -80, forearm: 150 }, to: { elbow: -80 }, ends: ["Pronation", "Supination"], pull: ["msk:supinator", "msk:biceps-brachii"] },
  "stand-tall": { view: V([0, 1.2, 0.08], 0.5, -84), from: { spineX: 52, shoulderX: -50 }, to: { spineX: 0, shoulderX: 0 }, both: true, ends: ["Trunk flexed", "Trunk extended"], whole: ["s:iliocostalis", "s:longissimus", "s:spinalis"] },
};

const TURN = Math.PI * 2;
/** Where the middle fingertip presses, on the bone at rest and on the hold. The rest of the arm is carried to suit. */
const TIP = new Vector3(-0.2862, 0.7079, 0.0924);
export const PRESS = new Vector3(-0.283, 0.752, 0.107);
function onHold(p: Pose): Pose {
  const by = PRESS.clone().sub(TIP.clone().applyMatrix4(rigs(p)[rigOfFinger(3, 2)]!)).multiplyScalar(1000);
  return { ...p, carryX: by.x, carryY: by.y, carryZ: by.z };
}
/** The pose part way through, from 0 to 1. */
export function poseAt(m: Motion, k: number): Pose {
  return m.hold ? onHold(between(m, k)) : between(m, k);
}
function between(m: Motion, k: number): Pose {
  if (m.loop) return { shoulderZ: m.from.shoulderZ! + m.to.shoulderZ! * Math.cos(k * TURN), shoulderX: m.from.shoulderX! - m.to.shoulderX! * Math.sin(k * TURN) };
  const stops = [m.from, ...(m.through ?? []), m.to];
  const last = stops.length - 1;
  if (m.overlap !== undefined && k > 0 && k < 1) {
    const each = 1 / (1 + (last - 1) * (1 - m.overlap));
    const out: Pose = {};
    for (let i = 0; i < last; i++) {
      const [a, b] = [stops[i]!, stops[i + 1]!];
      const done = glide((k - i * (1 - m.overlap) * each) / each);
      for (const j of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<Joint>) out[j] = (out[j] ?? (m.from[j] ?? 0)) + ((b[j] ?? 0) - (a[j] ?? 0)) * done;
    }
    return out;
  }
  const n = Math.min(last - 1, Math.floor(k * last));
  return mixPose(stops[n]!, stops[n + 1]!, k * last - n);
}
