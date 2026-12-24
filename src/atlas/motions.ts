import type { Pose } from "./moves";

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
  /** Runs round and round instead of there and back. */
  loop?: boolean;
  /** The cards at each end, which use the still picture of that end. */
  cards?: [from: string | null, to: string | null];
}
const V = (at: [number, number, number], r: number, az = 0, el = 0) => ({ at, r, az, el });
const raise: Pose = { shoulderZ: -62, scapulaTurn: -30 };
const behind = V([-0.17, 1.36, -0.03], 0.27, 180);
const RAISE = { view: behind, from: {}, to: raise, ends: ["Arm down", "Arm raised"] as [string, string] };

export const MOTIONS: Record<string, Motion> = {
  "raise-1": { ...RAISE, pull: ["msk:deltoid", "msk:supraspinatus"] },
  "raise-2": { ...RAISE, pull: ["msk:supraspinatus", "msk:infraspinatus", "msk:teres-minor", "msk:subscapularis"] },
  "raise-3": { ...RAISE, view: V([-0.15, 1.34, -0.03], 0.27, 214), pull: ["msk:serratus-anterior"] },
  flexion: { view: V([-0.2, 1.17, 0.06], 0.31, -68), from: {}, to: { elbow: -120 }, ends: ["Extension", "Flexion"], cards: ["found:extension", "found:flexion"] },
  abduction: { view: V([-0.24, 1.27, 0], 0.4), from: { shoulderZ: 0 }, to: { shoulderZ: -75 }, ends: ["Adduction", "Abduction"], cards: ["found:adduction", "found:abduction"] },
  rotation: { view: V([-0.16, 1.22, 0.08], 0.32, -18, 34), from: { elbow: -90, shoulderY: 55 }, to: { elbow: -90, shoulderY: -50 }, ends: ["Medial rotation", "Lateral rotation"], cards: ["found:medial-rotation", "found:lateral-rotation"] },
  pronation: { view: V([-0.245, 0.93, 0.01], 0.2), from: {}, to: { forearm: 155 }, ends: ["Supination", "Pronation"], cards: ["found:supination", "found:pronation"] },
  dorsiflexion: { view: V([-0.078, 0.1, 0.02], 0.16, -90), from: { ankle: 38 }, to: { ankle: -18 }, ends: ["Plantarflexion", "Dorsiflexion"], both: true, cards: ["found:plantarflexion", "found:dorsiflexion"] },
  inversion: { view: V([-0.078, 0.09, 0.02], 0.15, 4), from: { subtalar: -18 }, to: { subtalar: 28 }, ends: ["Eversion", "Inversion"], cards: ["found:eversion", "found:inversion"] },
  elevation: { view: V([-0.09, 1.36, -0.03], 0.23, 180), from: { scapulaY: -8 }, to: { scapulaY: 34 }, ends: ["Depression", "Elevation"], cards: ["found:depression", "found:elevation"] },
  protraction: { view: V([-0.07, 1.36, 0], 0.23, 205, 30), from: { scapulaSlide: -9 }, to: { scapulaSlide: 15 }, ends: ["Retraction", "Protraction"], cards: ["found:retraction", "found:protraction"] },
  "shoulder-blade-turn": { view: V([-0.13, 1.33, -0.03], 0.26, 180), from: {}, to: { shoulderZ: -62, scapulaTurn: -32 }, ends: ["Downward rotation", "Upward rotation"], cards: ["found:downward-rotation", "found:upward-rotation"] },
  "wrist-tilt": { view: V([-0.262, 0.83, 0.02], 0.13), from: { wristZ: 32 }, to: { wristZ: -20 }, ends: ["Ulnar deviation", "Radial deviation"], cards: ["found:ulnar-deviation", "found:radial-deviation"] },
  "lateral-flexion": { view: V([-0.04, 1.27, 0], 0.5), from: {}, to: { spineZ: 26 }, ends: ["Upright", "Lateral flexion"], cards: [null, "found:lateral-flexion"] },
  opposition: { view: V([-0.262, 0.8, 0.03], 0.12, 12), from: {}, to: { thumb: 75 }, ends: ["Thumb out", "Opposition"], cards: [null, "found:opposition"] },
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

const TURN = Math.PI * 2;
/** The pose part way through, from 0 to 1. */
export function poseAt(m: Motion, k: number): Pose {
  if (m.loop) return { shoulderZ: m.from.shoulderZ! + m.to.shoulderZ! * Math.cos(k * TURN), shoulderX: m.from.shoulderX! - m.to.shoulderX! * Math.sin(k * TURN) };
  const keys = new Set([...Object.keys(m.from), ...Object.keys(m.to)] as (keyof Pose)[]);
  return Object.fromEntries([...keys].map((j) => [j, (m.from[j] ?? 0) * (1 - k) + (m.to[j] ?? 0) * k]));
}
