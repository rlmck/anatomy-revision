// Every still picture the app shows, and how to take it. The same viewer draws them as draws the live atlas.
import { boneOf, NERVES, onBody, partsOf, type Place, PLACES, placeById, placeOf } from "../../src/atlas/anatomy";
import { look, NONE, skeleton, type Mode, type Show } from "../../src/atlas/looks";
import { MOTIONS, poseAt, PRESS } from "../../src/atlas/motions";
import { type Pose, RIG, rigs } from "../../src/atlas/moves";
import { jointById } from "../../src/atlas/joints";
import { LABELS } from "../../src/atlas/labels";
import { MARK_CLEAR, POINTER, viewOf, viewOfMark, WHOLE } from "../../src/atlas/stage";
import { landmarkById, landmarks, packs, type Pack, SKULL, type Structure, structureById, structures } from "../../src/atlas/structures";
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Quaternion, SphereGeometry, TubeGeometry, CatmullRomCurve3, Vector3, DoubleSide, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, type Scene as World } from "three";
import { type Look, type Role, type View, Viewer } from "../../src/atlas/viewer";
import { cards } from "../../src/content";
import { type JointItem, joints as jointPages } from "../../src/jointPages";
import { type Region, REGIONS } from "./regions";

type Sheet = "sagittal" | "midsagittal" | "parasagittal" | "frontal" | "transverse" | "oblique";
type P3 = [number, number, number];
type Mark = { kind: "arrow" | "rod"; from: P3; to: P3 } | { kind: "trail" | "path"; pts: P3[] } | { kind: "dot" | "patch"; at: P3; r?: number } | { kind: "couch"; at: P3; size: P3 };
export interface Scene {
  id: string;
  w: number;
  h: number;
  view: View;
  look: (s: Structure, role: Role, pack: Pack) => Look;
  halve?: boolean;
  pose?: Pose;
  /** Ids whose place in the picture is wanted. */
  find?: readonly string[];
  /** A point on the model whose place is wanted. */
  mark?: [number, number, number];
  /** Fingers pointing up, the way you see your own hand. */
  over?: boolean;
  /** The right leg by itself, as Label it draws it. */
  right?: boolean;
  /** Points at where a muscle starts (1) or ends (2). */
  end?: [string, 1 | 2];
  /** Also save which structure is at each point, for tapping and filling in. */
  map?: boolean;
  /** Sheets of colour drawn through the body, for the planes. */
  sheets?: Sheet[];
  /** Arrows, rods, dots and patches drawn over the body to show an idea. */
  marks?: Mark[];
  both?: boolean;
  whole?: boolean;
  /** Muscles drawn as strands, and how hard they're pulling. */
  pull?: readonly string[];
  tight?: number;
  /** Fingers to draw the long flexor tendon of, and pulleys that aren't holding it. */
  tendons?: readonly number[];
  without?: readonly string[];
  /** A climbing hold under the fingertips. */
  hold?: boolean;
  /** Quarter turns of the finished picture, clockwise: a body lying down. */
  quarter?: number;
  /** Also save where a pointer can go for every card in view. */
  label?: boolean;
  /** Points to colour the bone round, each with how far the colour spreads, for a joint or one place on a bone. */
  around?: readonly (readonly [x: number, y: number, z: number, r: number])[];
  /** The only bone that takes that colour. */
  around1?: string;
  /** What's picked out takes the colour kept for that. */
  lit?: boolean;
  /** Say which part of the body it is, and where that is on a small whole figure. */
  told?: boolean;
  /** What a joint's page lists beside it. The picture is then left pale, and a map says where each one is so the page can colour it. */
  items?: readonly JointItem[];
}
const base: Show = { place: null, layer: 1, on: NONE, parts: [], mode: "place", nerveIds: [] };
const scene = (id: string, view: View, show: Partial<Show>, extra: Partial<Scene> = {}): Scene => ({ id, w: 720, h: 600, view, look: look({ ...base, ...show }), ...extra });
const ofPlace = (p: Place): View => ({ at: p.at, r: p.r, az: p.az, el: p.el ?? 0 });

/** The pictures for Label it, numbered because a name would be a clue. src/label.ts says what each one shows. */
const DROP: Record<string, RegExp> = {
  // Flat tendon painted as muscle, or a part whose edge or name could fairly be argued with.
  l3: /oblique/, l6: /ribs/, l7: /ribs|glenoid-fossa/, t1: /oblique/, t2: /gluteus-medius/, t3: /ischium/, t4: /ischium/, t6: /acetabulum/, t7: /ischium/,
  // A tendon or sheet on its way to somewhere else, which could as well be named for what's under it.
  k1: /iliotibial|sartorius|gracilis|tuberosity/, k2: /iliotibial|vastus|gracilis/, k5: /rectus/, k6: /iliotibial|rectus|femur|tibia$/, a1: /iliotibial|rectus|sartorius|patella|tuberosity|malleolus|metatarsals/, a2: /iliotibial|femoris|semi|sartorius|fibula$|fibularis/, a3: /iliotibial|femoris|sartorius|tuberosity|fibula$|metatarsals|patella|achilles/, a4: /femur|menisc|cl$/, a5: /fibula$/, a6: /tibia$/, a7: /talus/,
  // Wrist flexors and extensors are pointed at where nothing else runs alongside.
  h1: /triceps|palmaris|carpi-radialis|digitorum/, h2: /carpi-radialis|brachioradialis/, h3: /palmaris|carpi-radialis|radius|metacarpals/, h4: /humerus|epicondyle|digitorum/, h6: /^msk:ulna$/,
  p1: /acetabulum|ribs/, p2: /ischium/, p3: /acetabulum|hip-bone|ribs|gluteus|pelvic-floor/, p5: /ischium|gluteus/, p6: /hip-bone|gluteus-minimus|semimembranosus|pectineus|adductor/, p7: /adductor/,
};
/** Where a pointer goes when the middle of the part would be next to something else. */
const AIM: Record<string, Record<string, [number, number]>> = { h5: { "msk:metacarpals": [0.497, 0.45] } };

/* ---------- covers and ideas ---------- */
const SPINE = ["msk:atlas", "msk:axis", "msk:cervical-vertebrae", "msk:thoracic-vertebrae", "msk:lumbar-vertebrae", "msk:sacrum", "s:coccyx", "msk:intervertebral-disc"];
const bones = skeleton({});
/** From the side, only the near limbs, so a pose isn't muddled by the far ones staying straight. */
const V3 = (at: View["at"], r: number, az = 0, el = 0): View => ({ at, r, az, el });
const placeScene = (id: string, place: string, view: Partial<View> = {}, show: Partial<Show> = {}) => {
  const p = placeById.get(place)!;
  return scene(id, { ...ofPlace(p), ...view }, { place: p, ...show });
};
const parted = (id: string, card: string, view: Partial<View> = {}, mode: Mode = "place") => {
  const s = plainly(card, mode);
  return { ...s, id, view: { ...s.view, ...view }, find: undefined, mark: undefined } as Scene;
};
const posed = (id: string, view: View, pose: Pose, extra: Partial<Scene> = {}): Scene => ({ id, w: 720, h: 600, view, look: bones, pose, ...extra });
/** Lying with the knees up: the thighs rise, the shins come back down, and the soles lie flat. */
const CROOK: Pose = { hipX: -50, knee: 105, ankle: 35 };
const SIT: Pose = { hipX: -90 };
/** Several structures picked out together, for an idea that isn't one part. */
const lit = (id: string, ids: string[], view: View, extra: Partial<Scene> & { mode?: Mode; clear?: string[]; place?: string } = {}): Scene => {
  const parts = ids.map((x) => structureById.get(x)!);
  const { mode = "place", clear = [], place, ...rest } = extra;
  return scene(id, view, { parts, mode, clear, layer: parts[0]!.layer, ...(place && { place: placeById.get(place)! }) }, rest);
};
/** With some of the bones in front taken right away. */
const bare = (s: Scene, off: readonly string[]): Scene => ({ ...s, look: (x, role, pack) => (off.includes(x.id) ? { solid: 0 } : s.look(x, role, pack)) });
const kind = (pack: Pack, k: string) => structures.filter((s) => s.at[pack] && s.kind === k).map((s) => s.id);
/** Standing on one leg, with a dot on each joint that reports where it is. */
const balancing = (): Scene => {
  const pose: Pose = { shoulderZ: -74, elbow: -46, hipX: -58, knee: 88, ankle: 8 };
  const rig = rigs(pose);
  const dot = (at: P3, k?: keyof typeof RIG, by = 1): Mark => ({ kind: "dot", at: (k ? new Vector3(...at).applyMatrix4(rig[RIG[k]]!) : new Vector3(...at)).toArray().map((v, i) => (i === 0 ? v * by : v)) as P3, r: 0.019 });
  const [elbow, wrist, knee, ankle]: P3[] = [[-0.217, 1.11, -0.035], [-0.252, 0.861, 0.012], [-0.08, 0.435, -0.01], [-0.077, 0.085, -0.03]];
  return posed("neuro:proprioception", V3([0, 0.87, 0], 0.96, -24, 4), pose, { whole: true, marks: [dot([-0.17, 1.385, -0.02]), dot([-0.085, 0.865, 0]), dot(elbow, "humerus"), dot(wrist, "ulna"), dot(knee, "femur"), dot(ankle, "shank"), ...([[-0.17, 1.385, -0.02], [-0.085, 0.865, 0], elbow, wrist, knee, ankle] as P3[]).map((p) => dot(p, undefined, -1))] });
};
/** Bones that hide the spine from the side. */
const BONES_BESIDE = ["msk:true-ribs", "msk:false-ribs", "msk:floating-ribs", "msk:scapula", "msk:humerus", "msk:hip-bone", "msk:clavicle", "msk:sternum", "s:costal-cartilages", "msk:radius", "msk:ulna"];
const ideas = (): Scene[] => {
  const torso = V3([0, 1.27, 0], 0.5, -34, 12);
  const front = V3([0, 1.24, 0], 0.46);
  const arm = V3([-0.17, 1.14, 0], 0.42);
  const lying = { w: 480, h: 860, whole: true, both: true };
  const couch = (z: number): Mark[] => [{ kind: "couch", at: [0, 0.86, z], size: [0.7, 1.9, 0.035] }];
  const heart = placeById.get("heart")!;
  const brain = placeById.get("brain")!;
  const inFront = ["neuro:temporal-lobe", "s:limbic-lobe", "s:insula", "s:hippocampus", "s:amygdala", ...structures.filter((x) => x.at.brain && /-nerve$/.test(x.id)).map((x) => x.id)];
  const of = (id: string, card: string, view: Partial<View> = {}, mark = plainly(card).mark): Scene => ({ ...plainly(card), id, view: { ...plainly(card).view, ...view }, mark });
  return [
    posed("found:anatomical-position", V3([0, 0.86, 0], 0.95), {}, { whole: true }),
    posed("found:supine", V3([0, 0.86, 0], 0.54, -90), {}, { ...lying, quarter: 3, marks: couch(-0.15) }),
    posed("found:prone", V3([0, 0.86, 0], 0.54, -90), { ankle: 38 }, { ...lying, quarter: 1, marks: couch(0.165) }),
    posed("found:side-lying", V3([0.04, 0.86, 0], 0.54, -14), { hipX: -42, knee: 62, shoulderX: -70, shoulderY: 62, elbow: -80 }, { ...lying, quarter: 1, marks: [{ kind: "couch", at: [0.238, 0.86, 0.1], size: [0.03, 1.9, 0.5] }] }),
    posed("found:long-sitting", V3([0, 1.2, 0.36], 0.72, -78, 4), SIT, { both: true, whole: true, marks: [{ kind: "couch", at: [0, 0.755, 0.4], size: [0.7, 0.035, 1.4] }] }),
    posed("found:crook-lying", V3([0, 0.98, 0.12], 0.5, -90), CROOK, { ...lying, quarter: 3, marks: couch(-0.15) }),
    ...(["sagittal", "midsagittal", "parasagittal", "frontal", "transverse", "oblique"] as const).map((k) => scene(`found:${k}-plane`, torso, {}, { sheets: [k] })),
    posed("found:frontal-axis", V3([0, 0.9, 0.1], 0.5, -48, 8), { hipX: -62, knee: 30 }, { marks: [{ kind: "rod", from: [-0.34, 0.86, 0], to: [0.3, 0.86, 0] }] }),
    posed("found:sagittal-axis", V3([-0.12, 1.27, 0], 0.48, -30, 10), { shoulderZ: -72 }, { marks: [{ kind: "rod", from: [-0.17, 1.383, -0.32], to: [-0.17, 1.383, 0.32] }] }),
    posed("found:vertical-axis", V3([0, 1.3, 0], 0.52, -20, 14), { spineY: 38 }, { marks: [{ kind: "rod", from: [0, 0.8, -0.03], to: [0, 1.8, -0.03] }] }),
    scene("found:medial", front, {}, { marks: [{ kind: "arrow", from: [-0.27, 1.27, 0.2], to: [-0.03, 1.27, 0.2] }, { kind: "arrow", from: [0.27, 1.27, 0.2], to: [0.03, 1.27, 0.2] }] }),
    scene("found:lateral", front, {}, { marks: [{ kind: "arrow", from: [-0.03, 1.27, 0.2], to: [-0.27, 1.27, 0.2] }, { kind: "arrow", from: [0.03, 1.27, 0.2], to: [0.27, 1.27, 0.2] }] }),
    scene("found:proximal", arm, {}, { marks: [{ kind: "arrow", from: [-0.31, 0.86, 0.1], to: [-0.235, 1.33, 0.1] }] }),
    scene("found:distal", arm, {}, { marks: [{ kind: "arrow", from: [-0.235, 1.33, 0.1], to: [-0.31, 0.86, 0.1] }] }),
    scene("found:superior", front, {}, { marks: [{ kind: "arrow", from: [0, 1.0, 0.2], to: [0, 1.5, 0.2] }] }),
    scene("found:inferior", front, {}, { marks: [{ kind: "arrow", from: [0, 1.5, 0.2], to: [0, 1.0, 0.2] }] }),
    scene("found:anterior", V3([0, 1.27, 0], 0.46, -90), {}, { marks: [{ kind: "arrow", from: [-0.3, 1.24, 0], to: [-0.3, 1.24, 0.34] }] }),
    scene("found:posterior", V3([0, 1.27, 0], 0.46, -90), {}, { marks: [{ kind: "arrow", from: [-0.3, 1.24, 0], to: [-0.3, 1.24, -0.34] }] }),
    lit("found:superficial", ["msk:pectoralis-major"], V3([-0.03, 1.3, 0], 0.23, -10), { place: "shoulder" }),
    lit("found:deep", ["msk:pectoralis-minor"], V3([-0.03, 1.3, 0], 0.23, -10), { place: "shoulder", clear: ["msk:pectoralis-major"] }),
    scene("found:ipsilateral", V3([0, 0.86, 0], 0.95), {}, { whole: true, marks: [{ kind: "rod", from: [-0.262, 0.82, 0.2], to: [-0.1, 0.08, 0.2] }, { kind: "dot", at: [-0.262, 0.82, 0.2], r: 0.035 }, { kind: "dot", at: [-0.1, 0.08, 0.2], r: 0.035 }] }),
    scene("found:contralateral", V3([0, 0.86, 0], 0.95), {}, { whole: true, marks: [{ kind: "rod", from: [-0.262, 0.82, 0.2], to: [0.1, 0.08, 0.2] }, { kind: "dot", at: [-0.262, 0.82, 0.2], r: 0.035 }, { kind: "dot", at: [0.1, 0.08, 0.2], r: 0.035 }] }),
    placeScene("found:palmar", "hand", { at: [-0.268, 0.8, 0.02], r: 0.11, az: 0 }),
    of("found:plantar", "msk:plantar-fascia"),
    scene("found:popliteal", V3([-0.08, 0.46, 0], 0.17, 180), { place: placeById.get("knee")! }, { marks: [{ kind: "patch", at: [-0.078, 0.47, -0.08], r: 0.036 }] }),
    scene("found:axillary", V3([-0.13, 1.3, 0], 0.22, 0), { place: placeById.get("shoulder")! }, { marks: [{ kind: "patch", at: [-0.152, 1.25, 0.06], r: 0.036 }] }),
    of("msk:tendon", "msk:achilles-tendon"),
    of("msk:ligament", "msk:mcl"),
    { ...plainly("msk:pectoralis-major", "attach"), id: "msk:origin", find: undefined, end: ["msk:pectoralis-major", 1] },
    { ...plainly("msk:pectoralis-major", "attach"), id: "msk:insertion", find: undefined, end: ["msk:pectoralis-major", 2] },
    of("msk:fascia", "msk:iliotibial-band"),
    of("msk:aponeurosis", "s:palmar-aponeurosis"),
    of("msk:dupuytrens-contracture", "s:palmar-aponeurosis"),
    of("msk:retinaculum", "s:flexor-retinaculum-wrist"),
    of("msk:windlass-mechanism", "msk:plantar-fascia"),
    lit("msk:hyaline-cartilage", ["s:costal-cartilages"], V3([0, 1.27, 0], 0.2, -8)),
    of("msk:fibrocartilage", "msk:intervertebral-disc"),
    lit("msk:joint-capsule", ["s:capsule-shoulder"], V3([-0.165, 1.37, -0.02], 0.085, -20)),
    of("msk:agonist", "msk:quadriceps"),
    of("msk:antagonist", "msk:hamstrings"),
    of("msk:synergist", "msk:biceps-brachii"),
    posed("msk:concentric-contraction", MOTIONS.curl!.view, { elbow: -118 }, { pull: ["msk:biceps-brachii"], tight: 1 }),
    posed("msk:eccentric-contraction", V3([0, 0.72, 0.05], 0.62, -72, 4), { hipX: -72, knee: 84, ankle: -14 }, { both: true, pull: ["msk:rectus-femoris", "msk:vastus-lateralis", "msk:vastus-medialis"], tight: 0.6 }),
    posed("msk:isometric-contraction", MOTIONS.curl!.view, { elbow: -80 }, { pull: ["msk:biceps-brachii"], tight: 0.8 }),
    of("msk:type-i-muscle-fibres", "msk:soleus"),
    lit("msk:fibrous-joint", ["msk:tibia", "msk:fibula"], V3([-0.08, 0.11, -0.03], 0.075, -20)),
    lit("msk:cartilaginous-joint", ["msk:intervertebral-disc"], V3([0, 1.04, -0.03], 0.1, -40)),
    lit("msk:synovial-joint", ["msk:femur", "msk:tibia", "msk:patella", "msk:medial-meniscus", "msk:lateral-meniscus"], V3([-0.075, 0.44, -0.02], 0.09, 30)),
    lit("msk:hinge-joint", ["msk:humerus", "msk:ulna"], V3([-0.217, 1.11, -0.035], 0.075, 0)),
    bare(lit("msk:pivot-joint", ["msk:atlas", "msk:axis"], V3([0, 1.52, -0.012], 0.055, 150, 48)), [...SKULL, "s:nasal-cartilages", "s:hyoid"]),
    lit("msk:ball-and-socket-joint", ["msk:hip-bone", "msk:femur"], V3([-0.09, 0.86, 0], 0.1, -30)),
    lit("msk:condyloid-joint", ["msk:radius", "msk:scaphoid", "msk:lunate"], V3([-0.255, 0.855, 0.02], 0.06, 0)),
    lit("msk:saddle-joint", ["msk:trapezium"], V3([-0.275, 0.83, 0.03], 0.05, -20), { mark: [-0.285, 0.839, 0.033] }),
    lit("msk:plane-joint", ["msk:capitate", "msk:hamate", "msk:trapezoid", "msk:scaphoid", "msk:lunate", "msk:triquetrum", "msk:trapezium"], V3([-0.26, 0.835, 0.02], 0.06, 0)),
    lit("msk:long-bone", ["msk:femur"], V3([-0.09, 0.67, 0], 0.27, 0)),
    lit("msk:short-bone", ["msk:scaphoid", "msk:lunate", "msk:triquetrum", "msk:pisiform", "msk:trapezium", "msk:trapezoid", "msk:capitate", "msk:hamate"], V3([-0.262, 0.835, 0.02], 0.075, 0)),
    lit("msk:flat-bone", ["msk:scapula"], V3([-0.12, 1.33, -0.06], 0.14, 180)),
    lit("msk:irregular-bone", ["msk:lumbar-vertebrae"], V3([0, 1.04, -0.05], 0.12, -120, 8)),
    lit("msk:sesamoid-bone", ["msk:patella"], V3([-0.085, 0.455, 0], 0.1, -25)),
    lit("msk:pneumatised-bone", ["msk:frontal-bone", "msk:maxilla", "msk:ethmoid-bone", "msk:sphenoid-bone"], V3([0, 1.585, 0.02], 0.12, -35, 2)),
    lit("msk:lordosis", ["msk:atlas", "msk:axis", "msk:cervical-vertebrae", "msk:lumbar-vertebrae"], V3([0, 1.2, -0.03], 0.42, -90), { clear: BONES_BESIDE }),
    lit("msk:kyphosis", ["msk:thoracic-vertebrae", "msk:sacrum"], V3([0, 1.2, -0.03], 0.42, -90), { clear: BONES_BESIDE }),
    of("msk:tennis-elbow", "msk:wrist-extensors", { r: 0.13, at: [-0.235, 1.07, -0.02] }, landmarkById.get("msk:lateral-epicondyle")!.at),
    of("neuro:afferent", "neuro:dorsal-root"),
    of("neuro:efferent", "neuro:ventral-root"),
    lit("neuro:cerebrospinal-fluid", ["neuro:brain-ventricles"], { ...ofPlace(placeById.get("brain")!) }, { place: "brain", clear: [...kind("brain", "nerve"), ...structures.filter((s) => s.at.brain && /lobe|cortex|insula|limbic|callosum|ganglia|thalamus/.test(s.id)).map((s) => s.id)] }),
    of("neuro:upper-motor-neuron", "neuro:primary-motor-cortex"),
    of("neuro:lower-motor-neuron", "neuro:sciatic-nerve"),
    of("neuro:knee-jerk", "msk:quadriceps", { at: [-0.08, 0.5, 0], r: 0.17, az: -40 }, [-0.086, 0.42, 0.012]),
    of("neuro:stretch-reflex", "msk:quadriceps"),
    of("neuro:ankle-jerk", "msk:achilles-tendon", { r: 0.13 }),
    of("neuro:biceps-reflex", "msk:biceps-brachii", { at: [-0.215, 1.14, 0], r: 0.13, az: -15 }, [-0.222, 1.105, -0.005]),
    of("neuro:triceps-reflex", "msk:triceps-brachii", { at: [-0.215, 1.14, 0], r: 0.13, az: 180 }, [-0.215, 1.135, -0.06]),
    lit("cardio:artery", kind("vessels", "artery"), V3([0, 1.25, 0], 0.46, -10), { place: "vessels" }),
    lit("cardio:vein", kind("vessels", "vein"), V3([0, 1.25, 0], 0.46, -10), { place: "vessels" }),
    lit("cardio:systole", ["cardio:left-ventricle", "cardio:right-ventricle"], ofPlace(heart), { place: "heart" }),
    lit("cardio:sinoatrial-node", ["cardio:right-atrium"], ofPlace(heart), { place: "heart", mark: [-0.024, 1.328, 0.025] }),
    of("cardio:carina", "cardio:bronchi", {}, [0.002, 1.363, -0.03]),
    of("cardio:right-main-bronchus", "cardio:bronchi", {}, [-0.028, 1.341, -0.03]),
    of("msk:sternal-angle", "msk:sternum", {}, [0, 1.362, 0.05]),
    ...([["manubrium", [[-0.016, 1.387, 0.05, 0.022], [0.016, 1.387, 0.05, 0.022], [0, 1.381, 0.06, 0.018], [-0.013, 1.37, 0.066, 0.016], [0.013, 1.37, 0.066, 0.016], [0, 1.367, 0.071, 0.0135]]], ["xiphoid-process", [[0, 1.222, 0.1, 0.019]]]] as [string, [number, number, number, number][]][]).map(([id, around]) => ({ ...plainly("msk:sternum"), id: `msk:${id}`, find: undefined, mark: undefined, lit: true, around, around1: "msk:sternum", look: bones })),
    lit("msk:anterior-triangle", ["msk:sternocleidomastoid"], V3([-0.02, 1.48, 0.01], 0.13, -40), { marks: [{ kind: "patch", at: [-0.02, 1.468, 0.052], r: 0.015 }] }),
    lit("msk:posterior-triangle", ["msk:sternocleidomastoid", "msk:trapezius"], V3([-0.03, 1.46, 0], 0.13, -80), { marks: [{ kind: "patch", at: [-0.07, 1.45, -0.02], r: 0.02 }] }),
    ...(["unilateral", "bilateral"] as const).map((k) => scene(`found:${k}`, V3([0, 0.5, 0], 0.5), {}, { both: true, marks: [{ kind: "patch", at: [-0.085, 0.455, 0.06], r: 0.05 }, ...(k === "bilateral" ? [{ kind: "patch", at: [0.085, 0.455, 0.06], r: 0.05 } as Mark] : [])] })),
    posed("neuro:wrist-drop", V3([-0.22, 1.1, 0.16], 0.2, -70, 6), { elbow: -88, forearm: 150, wrist: -70 }, { look: (x, role, pack) => (x.at.body && x.at.body[0] > -0.15 ? NONE : bones(x, role, pack)), halve: true, right: true }),
    posed("neuro:foot-drop", V3([-0.08, 0.33, 0.2], 0.34, -80, 2), { hipX: -48, knee: 62, ankle: 38 }, { look: (x, role, pack) => (x.at.body && (x.at.body[0] < -0.17 || x.at.body[1] > 0.9) ? NONE : bones(x, role, pack)), halve: true, right: true }),
    bare(lit("neuro:nucleus", ["neuro:basal-ganglia", "neuro:thalamus"], { ...ofPlace(brain), az: -60, el: 8 }, { place: "brain", clear: ["neuro:frontal-lobe", "neuro:parietal-lobe", "neuro:temporal-lobe", "neuro:occipital-lobe", "neuro:primary-motor-cortex", "neuro:primary-somatosensory-cortex", "neuro:corpus-callosum", "neuro:brain-ventricles"] }), inFront),
    bare(lit("neuro:reticular-activating-system", ["neuro:midbrain", "neuro:pons", "neuro:medulla-oblongata"], { at: [0, 1.625, 0], r: 0.1, az: -90, el: 0 }, { place: "brain", clear: ["neuro:frontal-lobe", "neuro:parietal-lobe", "neuro:temporal-lobe", "neuro:occipital-lobe", "neuro:primary-motor-cortex", "neuro:primary-somatosensory-cortex", "neuro:cerebellum", "neuro:corpus-callosum", "neuro:basal-ganglia"], marks: [{ kind: "arrow", from: [-0.03, 1.565, -0.012], to: [-0.03, 1.612, -0.008] }, { kind: "arrow", from: [-0.03, 1.625, -0.004], to: [-0.03, 1.665, 0.03] }, { kind: "arrow", from: [-0.03, 1.625, -0.014], to: [-0.03, 1.668, -0.045] }] }), inFront),
    bare({ ...plainly("msk:thoracic-vertebrae"), id: "cardio:costovertebral-joint", view: V3([0, 1.285, -0.03], 0.07, 0, 0), find: undefined, mark: undefined, lit: true, around: jointById.get("cardio:costovertebral-joint")!.at, look: bones }, ["msk:sternum", "s:costal-cartilages", "msk:clavicle"]),
    lit("cardio:transversus-thoracis", ["cardio:transversus-thoracis"], V3([0, 1.3, 0], 0.15, -14), { clear: ["msk:sternum", "s:costal-cartilages", "msk:clavicle", ...kind("body", "muscle").filter((x) => x !== "cardio:transversus-thoracis")] }),
    ((s: Scene): Scene => ({ ...s, look: (x, role, pack) => ({ ...s.look(x, role, pack), ...(x.id === "s:flexor-retinaculum-of-ankle" && { tint: true }) }) }))(lit("msk:tarsal-tunnel", ["s:flexor-retinaculum-of-ankle", "msk:tibialis-posterior", "msk:flexor-digitorum-longus", "msk:flexor-hallucis-longus"], V3([-0.072, 0.1, -0.02], 0.1, 112), { halve: true, right: true })),
    lit("cardio:apex-of-the-heart", ["cardio:left-ventricle", "cardio:right-ventricle"], ofPlace(heart), { place: "heart", marks: [{ kind: "patch", at: [0.064, 1.252, 0.07], r: 0.011 }] }),
    lit("cardio:bucket-handle-movement", ["msk:true-ribs", "msk:false-ribs"], V3([0, 1.24, 0], 0.27, 0), { marks: [{ kind: "arrow", from: [-0.13, 1.17, 0.05], to: [-0.2, 1.24, 0.05] }, { kind: "arrow", from: [0.13, 1.17, 0.05], to: [0.2, 1.24, 0.05] }] }),
    lit("cardio:pump-handle-movement", ["msk:sternum", "msk:true-ribs"], V3([0, 1.27, 0.02], 0.27, -90), { marks: [{ kind: "arrow", from: [0, 1.27, 0.11], to: [0, 1.34, 0.18] }] }),
    // Areas of the brain that the model doesn't have as parts of their own: the lobe is lit, and a patch says where in it.
    ...([["broca-s-area", "frontal-lobe", 90, 1.63, 0.034, 0.011], ["wernicke-s-area", "temporal-lobe", 90, 1.634, -0.045, 0.0115], ["prefrontal-cortex", "frontal-lobe", 90, 1.645, 0.053, 0.018], ["premotor-cortex", "frontal-lobe", 90, 1.664, 0.022, 0.0115], ["primary-auditory-cortex", "temporal-lobe", 90, 1.632, -0.013, 0.0085]] as const).map(([id, lobe, az, y, z, r]) =>
      lit(`neuro:${id}`, [`neuro:${lobe}`], { ...ofPlace(brain), az, el: 0 }, { place: "brain", marks: [{ kind: "patch", at: [az > 0 ? 0.06 : -0.06, y, z], r }] })),
    lit("neuro:primary-visual-cortex", ["neuro:occipital-lobe"], { ...ofPlace(brain), az: 155, el: 0 }, { place: "brain", marks: [{ kind: "patch", at: [0, 1.622, -0.09], r: 0.014 }] }),
    lit("neuro:central-sulcus", ["neuro:primary-motor-cortex", "neuro:primary-somatosensory-cortex"], { ...ofPlace(brain), az: -90, el: 12 }, { place: "brain", mark: [-0.05, 1.668, -0.012] }),
    lit("neuro:cerebral-cortex", ["neuro:frontal-lobe", "neuro:parietal-lobe", "neuro:temporal-lobe", "neuro:occipital-lobe", "neuro:primary-motor-cortex", "neuro:primary-somatosensory-cortex"], { ...ofPlace(brain), az: -60, el: 12 }, { place: "brain" }),
    bare(lit("cardio:central-chemoreceptors", ["neuro:medulla-oblongata"], { at: [0, 1.578, -0.01], r: 0.05, az: -14, el: 0 }, { place: "brain", marks: [{ kind: "dot", at: [-0.007, 1.566, -0.006], r: 0.0022 }, { kind: "dot", at: [0.007, 1.566, -0.006], r: 0.0022 }] }), inFront),
    bare(lit("cardio:respiratory-centre", ["neuro:medulla-oblongata", "neuro:pons"], { at: [0, 1.6, -0.01], r: 0.075, az: -90, el: 0 }, { place: "brain" }), inFront),
    lit("cardio:baroreceptors", ["cardio:aorta", "s:common-carotid-artery", "s:internal-carotid-artery"], V3([0, 1.42, 0], 0.15, -20), { place: "vessels", clear: ["msk:sternum", "msk:clavicle", "msk:true-ribs", "s:costal-cartilages", ...kind("vessels", "vein")], marks: [{ kind: "dot", at: [-0.03, 1.495, 0.005], r: 0.006 }, { kind: "dot", at: [0.03, 1.495, 0.005], r: 0.006 }, { kind: "dot", at: [0.01, 1.375, 0], r: 0.006 }] }),
    lit("cardio:systemic-circulation", [...kind("vessels", "artery"), ...kind("vessels", "vein")], { ...WHOLE, r: 0.92 }, { place: "vessels", whole: true }),
    lit("cardio:first-heart-sound", ["cardio:tricuspid-valve", "cardio:mitral-valve"], ofPlace(heart), { place: "heart" }),
    lit("cardio:second-heart-sound", ["cardio:aortic-valve", "cardio:pulmonary-valve"], ofPlace(heart), { place: "heart" }),
    lit("neuro:phrenic-nerve", ["cardio:diaphragm"], V3([0, 1.31, 0], 0.27, -12), { clear: kind("body", "muscle").filter((x) => !/diaphragm/.test(x)), marks: [{ kind: "path", pts: [[-0.02, 1.475, -0.02], [-0.036, 1.44, 0], [-0.034, 1.39, 0.02], [-0.045, 1.32, 0.03], [-0.052, 1.25, 0.03], [-0.06, 1.2, 0.02]] }, { kind: "path", pts: [[0.02, 1.475, -0.02], [0.036, 1.44, 0], [0.034, 1.39, 0.02], [0.055, 1.32, 0.04], [0.068, 1.25, 0.04], [0.065, 1.195, 0.02]] }] }),
    ...([["spinous-process", -90, [0, 1.03, -0.055]], ["transverse-process", 180, [-0.034, 1.05, -0.04]], ["intervertebral-foramen", -90, [-0.015, 1.04, -0.0255]]] as const).map(([id, az, mark]) => lit(`msk:${id}`, ["msk:lumbar-vertebrae"], V3([0, 1.045, -0.035], az === 180 ? 0.09 : 0.075, az, 0), { mark: [...mark], clear: az === 180 ? [] : [...BONES_BESIDE, "msk:femur"] })),
    balancing(),
    posed("neuro:ataxia", V3([0, 0.93, 0], 0.92, -16, 4), { shoulderZ: -58, elbow: -30, hipZ: -19, spineZ: 13 }, { whole: true, both: true }),
    bare(lit("cardio:peripheral-chemoreceptors", ["cardio:aorta", "s:common-carotid-artery", "s:internal-carotid-artery", "s:external-carotid-artery"], V3([0, 1.45, 0], 0.118, -40), { place: "vessels", clear: ["msk:sternum", "msk:clavicle", "msk:true-ribs", "s:costal-cartilages", ...kind("vessels", "vein")], marks: [[-0.03, 1.497, 0.003], [0.03, 1.497, 0.003], [0.01, 1.375, 0.004]].map((at) => ({ kind: "dot", at: at as P3, r: 0.005 })) }), kind("vessels", "vein")),
    posed("neuro:myotome", V3([-0.2, 1.36, 0], 0.22, -14, 4), { shoulderZ: -78 }, { pull: ["msk:deltoid", "msk:supraspinatus"], tight: 1 }),
    lit("cardio:calf-muscle-pump", ["msk:gastrocnemius", "msk:soleus"], V3([-0.08, 0.27, 0], 0.24, 160)),
    lit("cardio:inspiration", ["cardio:diaphragm", "cardio:external-intercostals"], V3([0, 1.24, 0], 0.24, -25), { clear: kind("body", "muscle").filter((x) => !/diaphragm|external-inter/.test(x)) }),
  ];
};
function covers(): Scene[] {
  return [
    posed("topic-position", V3([0, 0.95, 0.12], 0.62, -90), CROOK, { quarter: 3, w: 600, h: 720, both: true, marks: [{ kind: "couch", at: [0, 0.86, -0.15], size: [0.7, 1.9, 0.035] }] }),
    scene("topic-plane", V3([0, 1.27, 0], 0.5, -34, 12), {}, { sheets: ["sagittal", "frontal", "transverse"] }),
    scene("topic-direction", V3([0, 1.42, 0], 0.32, -38, 4), {}),
    posed("topic-movement", V3([-0.12, 1.3, 0.05], 0.42, -30, 4), { shoulderZ: -62, elbow: -70, forearm: 60 }),
    parted("topic-region", "msk:axial-skeleton", { at: [0, 1.32, -0.02], r: 0.4, az: -115 }),
    posed("topic-alignment", V3([0, 0.5, 0], 0.32, 0), {}),
    parted("topic-tissue", "msk:achilles-tendon", { r: 0.15, az: -130 }),
    parted("topic-fascia", "msk:plantar-fascia"),
    placeScene("topic-musclefunc", "elbow", { r: 0.19, az: -20 }),
    parted("topic-jointclass", "msk:hip-joint", { r: 0.12 }),
    scene("topic-bonetype", V3([-0.2, 0.93, 0], 0.2, -10), {}, { look: bones }),
    scene("topic-bonebio", V3([-0.09, 0.8, 0], 0.14, 12), {}, { look: bones }),
    scene("topic-skull", V3([0, 1.585, 0.01], 0.125, -38, 4), {}, { look: bones }),
    scene("topic-axial", V3([0, 1.18, -0.02], 0.36, 155), {}, { look: bones }),
    scene("topic-upperbone", V3([-0.2, 1.15, -0.01], 0.34, -14), {}, { look: bones }),
    scene("topic-lowerbone", V3([-0.03, 0.82, 0], 0.26, -20), {}, { look: bones }),
    placeScene("topic-shoulder", "shoulder", { at: [-0.1, 1.35, -0.02], r: 0.2, az: -155 }),
    placeScene("topic-arm", "hand", { at: [-0.25, 0.92, 0.02], r: 0.21, az: 6 }),
    placeScene("topic-hip", "hip", { at: [-0.06, 0.76, -0.02], r: 0.28, az: -42 }),
    placeScene("topic-knee", "knee", { r: 0.115, az: -30 }, { layer: 4 }),
    placeScene("topic-ankle", "foot", { at: [-0.08, 0.13, 0.01], r: 0.17, az: -62, el: 4 }),
    placeScene("topic-trunk", "chest", { at: [0, 1.17, 0], r: 0.29, az: -22 }),
    placeScene("topic-system", "nerves", { at: [0, 1.32, 0], r: 0.4, az: 168 }),
    placeScene("topic-brain", "brain", { az: -105, el: 10 }),
    placeScene("topic-braincover", "brain", { az: 180, el: 14 }, { layer: 2 }),
    parted("topic-spinal", "neuro:spinal-cord", { r: 0.17, az: 165 }),
    parted("topic-cranial", "neuro:trigeminal-nerve", { r: 0.1 }),
    parted("topic-nerve", "neuro:brachial-plexus", { r: 0.2, at: [-0.12, 1.34, 0] }),
    parted("topic-reflex", "msk:quadriceps", { at: [-0.08, 0.52, 0], r: 0.2, az: -55 }),
    placeScene("topic-neurosign", "nerves", { at: [0, 1.47, 0], r: 0.24, az: 148 }),
    placeScene("topic-heart", "heart", { az: 12, el: 4 }),
    placeScene("topic-conduction", "heart", { az: -6, el: 0 }, { layer: 3 }),
    placeScene("topic-haemo", "heart", { az: 34, el: 14 }),
    placeScene("topic-vessel", "vessels", { at: [0, 1.28, 0], r: 0.42, az: -14 }),
    placeScene("topic-airway", "lungs", { at: [0, 1.3, 0], r: 0.13 }, { layer: 3 }),
    placeScene("topic-lung", "lungs", { az: -22, el: 4 }),
    placeScene("topic-volume", "lungs", { az: 28, el: -4 }),
    scene("topic-wordpart", V3([-0.262, 0.79, 0.02], 0.13, -10), {}, { look: bones }),
    parted("topic-neck", "msk:sternocleidomastoid", { at: [0, 1.5, 0], r: 0.16, az: -48 }),
    placeScene("topic-braindev", "brain", { az: -140, el: 24 }),
    parted("topic-nervefibre", "neuro:median-nerve", { at: [-0.23, 1.05, 0], r: 0.2, az: -8 }),
    parted("topic-chestwall", "cardio:external-intercostals", { at: [0, 1.28, 0], r: 0.24, az: -48 }),
    parted("topic-pressure", "cardio:diaphragm", { at: [0, 1.24, 0], r: 0.21, az: 24 }),
    placeScene("topic-gas", "lungs", { at: [-0.07, 1.3, 0.02], r: 0.075, az: -12 }, { layer: 3 }),
  ];
}

/** On the body, but easier to see in a drawing: the flaps of these valves are lost among their cords. */
const HAND_DRAWN = new Set(["cardio:atrioventricular-valves"]);

/** Something picked out as the 3D view first shows it, in its own colours. */
function plainly(id: string, mode: Mode = "place"): Scene {
  const mark = landmarkById.get(id);
  const place = placeOf(id)!;
  if (mark) return scene(id, { ...viewOfMark(id)!, r: 0.1 }, { place, layer: 5, parts: [boneOf(id)!], clear: MARK_CLEAR[id] ?? [] }, { mark: mark.at });
  const parts = partsOf(id);
  const v = viewOf(id, parts, place);
  return scene(id, { ...v, r: v.r * 0.98 }, { place, parts, mode, nerveIds: NERVES[id] ?? [], layer: parts[0]!.layer }, { find: parts.map((p) => p.id), mark: POINTER[id] });
}
/** A card's own picture. It has to be plain at a glance what's meant and where in the body it is, so there's more round it, and it takes a colour if its own is pale. */
function forCard(id: string): Scene {
  const s = plainly(id);
  const mark = landmarkById.get(id);
  const joint = jointById.get(id);
  const view = { ...s.view, r: Math.max(s.view.r, mark ? 0.15 : 0.09), ...FRAME[id] };
  // From an angle, the far leg gets tangled up with the near one.
  const { at: [x, y], az } = view;
  const one = Math.abs(x) > 0.02 && (y < 0.8 || (y < 1 && Math.abs(Math.sin((az * Math.PI) / 180)) > 0.4));
  const made = { ...s, view, lit: true, told: true, ...(one && { halve: true, right: true }) };
  if (mark) return { ...made, around: SPREAD[id] ?? [[...mark.at, 0.018]], around1: boneOf(id)!.id };
  // At a joint it's the place where the bones meet that's coloured, not the whole of each bone.
  if (joint) return { ...made, around: SPREAD[id] ?? joint.at };
  return { ...made, look: (x, role, pack) => { const l = s.look(x, role, pack); return l.glow && (pack === "brain" ? TAN.test(x.id) : PALE.has(x.kind)) ? { ...l, tint: true } : l; } };
}
/** Kinds that are nearly the colour of what's round them, so picking one out takes a colour of its own. */
const PALE = new Set<string>(["bone", "cartilage", "ligament", "tendon", "valve", "airway"]);
/** Parts of the brain model that are pale as well. Its lobes have strong colours of their own. */
const TAN = /spinal-cord|thalamus|basal|caudate|putamen|pallidus|lentiform|brainstem|midbrain|pons|medulla|optic|corpus-callosum/;
/** That colour. */
const LIT = "#dd8217";
/** The colour of anything else that's tinted. */
const TEAL = "#17806f";
const hex = (c: string) => new Color(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as P3);
/** Views that show more of the body round something, or a side it's easier to recognise from, than the 3D view starts with. */
const BRAIN: Partial<View> = { at: [-0.03, 1.612, 0], r: 0.108 };
const HEAD: Partial<View> = { at: [0, 1.6, 0.005], r: 0.13 };
const FRAME: Record<string, Partial<View>> = {
  ...Object.fromEntries("frontal-lobe parietal-lobe temporal-lobe occipital-lobe primary-motor-cortex primary-somatosensory-cortex cerebellum brainstem medulla-oblongata thalamus basal-ganglia".split(" ").map((x) => [`neuro:${x}`, BRAIN])),
  ...Object.fromEntries("frontal-bone parietal-bones temporal-bones occipital-bone sphenoid-bone ethmoid-bone nasal-bones lacrimal-bones zygomatic-bones maxilla palatine-bones inferior-nasal-conchae vomer mandible".split(" ").map((x) => [`msk:${x}`, HEAD])),
  "msk:lacrimal-bones": { at: [0, 1.585, 0.02], r: 0.1 },
  ...Object.fromEntries("scaphoid lunate triquetrum pisiform trapezium trapezoid capitate hamate".split(" ").map((x) => [`msk:${x}`, { r: 0.072 }])),
  "msk:clavicle": { at: [-0.1, 1.4, 0], r: 0.14 },
  "msk:tarsal-tunnel": { at: [-0.072, 0.09, -0.02], r: 0.085, az: 112 },
  "msk:patella": { r: 0.12 },
  "msk:talus": { at: [-0.08, 0.06, 0.02], az: 90, r: 0.105 },
  "msk:calcaneus": { at: [-0.08, 0.06, 0.02], az: -100, r: 0.105 },
  "msk:metatarsals": { at: [-0.09, 0.055, 0.02], r: 0.115 },
  "msk:supraspinatus": { at: [-0.12, 1.36, -0.05], r: 0.14 },
  "msk:infraspinatus": { r: 0.14 },
  "msk:teres-minor": { at: [-0.13, 1.335, -0.06], az: 180, r: 0.14 },
  "msk:teres-major": { at: [-0.14, 1.32, -0.06], r: 0.14 },
  "msk:subscapularis": { r: 0.13 },
  "msk:levator-scapulae": { r: 0.15 },
  "msk:supinator": { r: 0.14 },
  "msk:thenar-muscles": { at: [-0.27, 0.82, 0.03], r: 0.12 },
  "msk:gluteus-medius": { r: 0.17 },
  "msk:gluteus-minimus": { r: 0.17 },
  "msk:piriformis": { r: 0.17 },
  "msk:tensor-fasciae-latae": { r: 0.18 },
  "msk:pelvic-floor": { at: [0, 0.87, -0.03], r: 0.15 },
  "msk:soleus": { r: 0.21 },
  "msk:hip-joint": { r: 0.13 },
  "msk:acromioclavicular-joint": { r: 0.11 },
  "msk:knee-joint": { r: 0.115 },
  "msk:patellofemoral-joint": { r: 0.115 },
  "msk:talocrural-joint": { r: 0.105 },
  "msk:subtalar-joint": { at: [-0.08, 0.06, 0.01], r: 0.105 },
  "neuro:common-fibular-nerve": { r: 0.17 },
  "neuro:axillary-nerve": { r: 0.14 },
  "neuro:radial-nerve": { az: -150 },
  "neuro:femoral-nerve": { r: 0.5 },
  "cardio:superior-vena-cava": { at: [0, 1.32, 0.02], r: 0.12 },
  "cardio:inferior-vena-cava": { at: [-0.005, 1.25, 0.02], r: 0.13 },
};
/** How far each place on a bone reaches. */
const SPREAD: Record<string, [number, number, number, number][]> = {
  "msk:ilium": [[-0.1, 0.95, 0, 0.045], [-0.07, 0.93, -0.045, 0.036], [-0.09, 0.905, 0, 0.024]],
  "msk:ischium": [[-0.06, 0.818, -0.045, 0.03], [-0.066, 0.848, -0.034, 0.02]],
  "msk:pubis": [[-0.016, 0.845, 0.042, 0.022], [-0.045, 0.862, 0.034, 0.018], [-0.028, 0.822, 0.024, 0.015]],
  // These are small beside the bones that meet there, so the colour goes a little further than in the 3D view.
  "msk:acromioclavicular-joint": [[-0.1514, 1.4152, -0.0361, 0.022]],
  "msk:sternoclavicular-joint": [[-0.0183, 1.3944, 0.0392, 0.021]],
  "msk:bicipital-groove": [1.394, 1.389, 1.384, 1.379, 1.374, 1.369, 1.364].map((y) => [-0.1815, y, -0.011, 0.0055]),
  "msk:acetabulum": [[-0.077, 0.873, 0.002, 0.03]],
};

/* ---------- where in the body a picture is ---------- */
/** The small figure is ready-made facing eight ways, and a picture uses the nearest. */
const turned = (az: number) => ((Math.round(az / 45) * 45) % 360 + 360) % 360;
const figureView = (az: number): View => ({ at: [0, 0.862, 0], r: 0.92, az, el: 0, wide: 0.5 });
const FIGURE = { w: 200, h: 400 };
const figures = (): Scene[] => [0, 45, 90, 135, 180, 225, 270, 315].map((az) => ({ ...scene(`figure-${az}`, figureView(az), { layer: 1 }), ...FIGURE, whole: true }));
/** Regions that their place alone doesn't settle. */
const REGION: Record<string, string> = {
  "msk:atlas": "Neck",
  "msk:pectoralis-major": "Chest",
  "msk:serratus-anterior": "Chest",
  "msk:trapezius": "Upper back",
  "msk:latissimus-dorsi": "Back",
  "msk:erector-spinae": "Back",
  "neuro:spinal-cord": "Back",
  "neuro:dorsal-root": "Backbone",
  "neuro:ventral-root": "Backbone",
  "msk:pelvic-floor": "Lower body",
  "msk:tensor-fasciae-latae": "Right leg",
  "msk:greater-trochanter": "Right leg",
  "msk:hip-joint": "Lower body",
  "neuro:lumbar-plexus": "Belly",
  "neuro:vagus-nerve": "Neck and chest",
  "cardio:diaphragm": "Chest and belly",
  "cardio:aorta": "Chest",
  "cardio:superior-vena-cava": "Chest",
  "cardio:inferior-vena-cava": "Chest",
};
/** Which part of the body it is and from which side, in everyday words that name nothing in it. A test checks that against every Pulse question. */
function saying(id: string, { at: [x, y], r, az, el }: View): string {
  const pack = structureById.get(id)?.at.body ? "body" : (Object.keys(structureById.get(id)?.at ?? { body: 1 })[0] as Pack);
  const limb = Math.abs(x) > 0.02 && (y < 0.8 || Math.abs(x) > 0.16);
  const region = REGION[id] ?? (pack === "heart" ? "Heart" : pack === "brain" && y > 1.5 && r < 0.2 ? "Head" : y > 1.53 ? "Head" : y > 1.44 ? "Neck" : limb && y < 0.13 ? "Right foot" : limb && y < 0.82 && Math.abs(x) < 0.2 ? "Right leg" : limb && y < 0.87 ? "Right hand" : limb && y < 1.3 ? "Right arm" : Math.abs(x) > 0.08 && y > 1.28 ? "Right shoulder" : y > 1.2 ? (Math.abs(turned(az) - 180) < 50 ? "Upper back" : "Chest") : y > 0.98 ? (Math.abs(turned(az) - 180) < 50 ? "Lower back" : "Belly") : "Pelvis");
  const right = region.startsWith("Right");
  const side = (((az % 360) + 540) % 360) - 180;
  const turn = Math.abs(side);
  const from = el > 50 ? "above" : el < -50 ? "below" : turn <= 28 ? "the front" : turn >= 152 ? "behind" : turn > 62 && turn < 118 ? (right ? (side < 0 ? "the outer side" : "the inner side") : "the side") : turn < 90 ? "the front and side" : "behind and the side";
  // "Front" would point to the frontal bone.
  return region === "Head" && from === "the front" ? "Face, straight on" : `${region}, from ${from}`;
}

/* ---------- joints in full ---------- */
const LISTS = new Map(jointPages.flatMap((j) => j.chapters.flatMap((c) => c.blocks.flatMap((b) => ("items" in b && b.pic ? [[b.pic, b.items] as const] : [])))));
/** A picture beside a list keeps nothing tinted, because the page colours each thing in the list. */
const listed = (s: Scene): Scene => {
  const items = LISTS.get(s.id);
  return items ? { ...s, items, look: (x, role, pack) => ({ ...s.look(x, role, pack), tint: false }) } : s;
};
/** One right leg with only the parts named, for the pictures in content/joints.json. What each thing covers is in regions.ts, so look at that again if a view changes. */
const jointScene = (id: string, view: View, only: RegExp, h = 640, { tint, faint }: { tint?: RegExp; faint?: RegExp } = {}): Scene => listed({
  id: `joint-${id}`, w: 720, h, view, halve: true, right: true,
  look: (s, role, pack) => (role || (pack !== "body" && !tint?.test(s.id)) || !only.test(s.id) || (s.at.body && s.at.body[0] > 0.02) ? { solid: 0 } : { solid: 1, tint: pack === "body" && tint?.test(s.id), faint: faint?.test(s.id) ? 0.35 : 0 }),
});
/** The same for the wrist and hand, with fingers up, and with parts from the hand's own file. */
const handScene = (id: string, view: View, only: RegExp, h = 640, { tint, ...extra }: Partial<Scene> & { tint?: RegExp } = {}): Scene => listed({
  id: `joint-${id}`, w: 720, h, view, halve: true, right: true, over: true,
  look: (s, role) => (role || !only.test(s.id) || (s.at.body && s.at.body[0] > 0.02) ? { solid: 0 } : { solid: 1, tint: tint?.test(s.id) }),
  ...extra,
});
const CARPALS = "scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate";
const WRIST = `radius|ulna|metacarpals|${CARPALS}`;
const HAND = new RegExp(`^(msk:(${WRIST})|s:phalanges-hand)$`);
const and = (more: string, bones = HAND.source) => new RegExp(`${bones}|${more}`);
const wristBones = `^msk:(${WRIST})$`;
const LIGS_PALM = "^hand:(scapholunate|lunotriquetral|radioscaphocapitate|palmar-radioulnar|ulnolunate|ulnotriquetral|ulnocapitate|pisohamate|pisometacarpal)|collateral-ligament-of-wrist";
const LIGS_BACK = "^hand:(scapholunate|lunotriquetral|dorsal-radiocarpal|dorsal-intercarpal|dorsal-radioulnar)|collateral-ligament-of-wrist";
const hands = (): Scene[] => [
  handScene("wrist-palm", V3([-0.262, 0.838, 0.02], 0.052), new RegExp(wristBones)),
  handScene("wrist-back", V3([-0.258, 0.842, 0.02], 0.052, 180), new RegExp(wristBones)),
  handScene("wrist-ends", V3([-0.254, 0.86, 0.012], 0.024, 0, -72), /^msk:(radius|ulna)$/, 460),
  handScene("wrist-disc", V3([-0.252, 0.861, 0.012], 0.025, 0, -46), /^msk:(radius|ulna)$|disc-of-distal-radio|radioulnar/, 500),
  handScene("wrist-inside", V3([-0.252, 0.848, 0.015], 0.032, 180, 0), /^msk:(radius|ulna|lunate|triquetrum|scaphoid)$|disc-of-distal-radio|dorsal-radioulnar|ulnar-collateral-ligament-of-wrist|scapholunate|lunotriquetral/, 580, { tint: /ulnar-collateral|scapholunate|lunotriquetral|radioulnar/ }),
  handScene("wrist-ligs-palm", V3([-0.26, 0.85, 0.02], 0.034), and(LIGS_PALM, wristBones), 640, { tint: new RegExp(LIGS_PALM) }),
  handScene("wrist-ligs-back", V3([-0.257, 0.85, 0.02], 0.034, 180), and(LIGS_BACK, wristBones), 640, { tint: new RegExp(LIGS_BACK) }),
  handScene("wrist-tunnel", V3([-0.264, 0.835, 0.02], 0.05), and("^msk:flexor-digitorum-(superficialis|profundus)$|flexor-pollicis-longus|^neuro:(median|ulnar)-nerve$|digital-branches-(median|ulnar)|superficial-branch-ulnar", wristBones)),
  handScene("wrist-tunnels-back", V3([-0.255, 0.85, 0.01], 0.06, 180), and("extensor-(digitorum|indicis|digiti-minimi|carpi|pollicis)|abductor-pollicis-longus", wristBones), 700),
  handScene("wrist-bend", { ...V3([-0.24, 0.97, 0.01], 0.17, 0), wide: 0.55 }, and("s:flexor-carpi|palmaris-longus|^msk:(humerus)$", wristBones), 900),
  handScene("wrist-lift", { ...V3([-0.24, 0.97, 0.0], 0.17, 180), wide: 0.55 }, and("extensor-carpi|^msk:humerus$", wristBones), 900),
  handScene("hand-bones", { ...V3([-0.273, 0.785, 0.035], 0.1), wide: 0.85 }, HAND, 800),
  handScene("hand-joints", { ...V3([-0.273, 0.778, 0.035], 0.092, 180), wide: 0.85 }, HAND, 760),
  handScene("hand-knuckle", V3([-0.267, 0.783, 0.04], 0.032, 22), and("^hand:(mcp-side|plate-mcp|deep-transverse)"), 640, { tint: /hand:(mcp-side|deep-trans)/ }),
  handScene("hand-side", V3([-0.276, 0.748, 0.045], 0.052, -88), and("^hand:((mcp|pip|dip)-side-2|plate-(pip|dip)-2)"), 560, { tint: /side-2/, pose: { mcp3: 70, mcp4: 80, mcp5: 80, pip3: 60, pip4: 60, pip5: 60 } }),
  handScene("hand-pulleys", V3([-0.272, 0.76, 0.045], 0.069), and("^hand:a[1-5]-"), 760, { tendons: [2, 3, 4, 5] }),
  handScene("hand-sleeves", { ...V3([-0.268, 0.79, 0.04], 0.103), wide: 0.85 }, and("^hand:(sheath-(common|fpl)|a[1-5]-)"), 800),
  handScene("hand-long-palm", { ...V3([-0.262, 0.89, 0.02], 0.2), wide: 0.6 }, and("^msk:flexor-digitorum-superficialis$"), 900),
  handScene("hand-long-deep", { ...V3([-0.262, 0.89, 0.02], 0.2), wide: 0.6 }, and("^msk:(flexor-digitorum-profundus)$|flexor-pollicis-longus"), 900),
  handScene("hand-long-back", V3([-0.262, 0.825, 0.01], 0.13, 180), and("extensor-(digitorum|indicis|digiti-minimi|pollicis)|abductor-pollicis-longus"), 860),
  handScene("hand-small-palm", V3([-0.268, 0.812, 0.035], 0.058), and("(abductor|flexor)-pollicis-brevis|(abductor|flexor)-digiti-minimi-hand|lumbricals"), 680),
  handScene("hand-small-deep", V3([-0.268, 0.812, 0.035], 0.058), and("opponens|adductor-pollicis$|palmar-interossei"), 680),
  handScene("hand-between", V3([-0.268, 0.805, 0.03], 0.058, 180), and("dorsal-interossei"), 680),
  handScene("hand-nerves", { ...V3([-0.268, 0.795, 0.035], 0.103), wide: 0.85 }, and("^neuro:(median|ulnar)-nerve$|branches?-(median|ulnar)$|branch-ulnar"), 800),
  handScene("hand-arteries", { ...V3([-0.268, 0.795, 0.035], 0.103), wide: 0.85 }, and("palmar-arch$|palmar-(digital|metacarpal)-arteries|^cardio:(radial|ulnar)-artery$|(radial|ulnar)-artery"), 800),
];
/** The picture at the top of each joint's page and on its link, in the body's own colours. */
const fronts = (all: readonly Scene[]): Scene[] => ["knee-front", "shoulder-front", "hip-bones", "wrist-palm", "hand-pulleys"].map((id) => ({ ...all.find((s) => s.id === `joint-${id}`)!, id: `joint-cover-${id}`, items: undefined }));
const joints = (): Scene[] => [
  ...hands(),
  jointScene("knee-bones", V3([-0.082, 0.432, 0], 0.078, -12), /^msk:(femur|tibia|fibula|patella)$/),
  jointScene("knee-femur", V3([-0.08, 0.452, -0.01], 0.05, 0, -40), /^msk:femur$/, 520),
  jointScene("knee-tibia", V3([-0.08, 0.418, -0.02], 0.05, 0, 58), /^msk:(tibia|fibula)$/, 520),
  jointScene("knee-inside", V3([-0.08, 0.424, -0.02], 0.052, 0, 60), /^msk:(tibia|fibula|acl|pcl|.*meniscus)$|transverse-ligament-of-knee/, 580),
  jointScene("knee-front", V3([-0.082, 0.44, 0], 0.085, -8), /^msk:(femur|tibia|fibula|patella|mcl|lcl|rectus-femoris|iliotibial-band)$|vastus|patellar-retinaculum/),
  jointScene("knee-back", V3([-0.082, 0.46, 0], 0.085, 180), /^msk:(femur|tibia|fibula|mcl|lcl|semimembranosus|gastrocnemius)$|plantaris/),
  jointScene("knee-deep", V3([-0.082, 0.425, 0], 0.075, 180), /^msk:(femur|tibia|fibula|mcl|lcl|acl|pcl|.*meniscus)$|popliteus/),
  jointScene("knee-extend", V3([-0.105, 0.645, 0], 0.235, -14), /^msk:(femur|tibia|fibula|patella|hip-bone|rectus-femoris|iliotibial-band|tensor-fasciae-latae)$|vastus/, 860),
  jointScene("knee-bend", V3([-0.085, 0.53, 0], 0.2, 180), /^msk:(femur|tibia|fibula|hip-bone|biceps-femoris|semitendinosus|semimembranosus|gastrocnemius|sartorius|gracilis)$|gracilis|plantaris/, 860),
  jointScene("knee-turn", V3([-0.075, 0.45, -0.01], 0.105, 100), /^msk:(femur|tibia|fibula|patella|semitendinosus|semimembranosus|sartorius|gracilis|popliteus)$|gracilis|popliteus/, 640),
  jointScene("shoulder-bones", V3([-0.116, 1.343, 0], 0.0885, -8), /^msk:(clavicle|scapula|humerus|sternum)$/),
  jointScene("shoulder-behind", V3([-0.13, 1.335, 0], 0.108, 180), /^msk:(clavicle|scapula|humerus)$/),
  jointScene("shoulder-socket", V3([-0.135, 1.372, -0.03], 0.064, -72, 4), /^msk:scapula$/, 580),
  jointScene("shoulder-head", V3([-0.185, 1.365, -0.02], 0.058, 12), /^msk:humerus$/, 580),
  jointScene("shoulder-sc", V3([-0.032, 1.398, 0.03], 0.043, -4, 8), /^msk:(clavicle|sternum|true-ribs)$|costal-cartilages|sternoclavicular|interclavicular|costoclavicular/, 520),
  jointScene("shoulder-sc-ends", V3([-0.032, 1.398, 0.03], 0.043, -4, 8), /^msk:(clavicle|sternum|true-ribs)$|costal-cartilages|disc-of-sternoclavicular/, 520),
  jointScene("shoulder-ac-ends", V3([-0.145, 1.41, -0.03], 0.055, -20, 62), /^msk:(clavicle|scapula)$|disc-of-acromioclavicular/, 520),
  jointScene("shoulder-front", V3([-0.142, 1.39, 0], 0.056, -14), /^msk:(clavicle|scapula|humerus)$|glenohumeral-ligaments|coracohumeral|transverse-humeral|coraco-acromial|coracoclavicular|s:acromioclavicular-ligament/),
  jointScene("shoulder-inside", V3([-0.14, 1.383, -0.02], 0.05, -72, 4), /^msk:(scapula|clavicle)$|glenoid-labrum|glenohumeral-ligaments|coraco-acromial|coracoclavicular/, 580),
  jointScene("shoulder-cuff-front", V3([-0.13, 1.345, 0], 0.095, -10), /^msk:(clavicle|scapula|humerus|supraspinatus|subscapularis|biceps-brachii)$/),
  jointScene("shoulder-cuff-back", V3([-0.13, 1.338, 0], 0.105, 180), /^msk:(clavicle|scapula|humerus|supraspinatus|infraspinatus|teres-minor|teres-major|triceps-brachii)$/),
  jointScene("shoulder-lift", V3([-0.125, 1.315, 0], 0.145, -14), /^msk:(clavicle|scapula|humerus|sternum|true-ribs|deltoid|pectoralis-major|biceps-brachii)$|costal-cartilages|coracobrachialis/, 720),
  jointScene("shoulder-lift-deep", V3([-0.13, 1.32, 0], 0.13, -10), /^msk:(clavicle|scapula|humerus|sternum|true-ribs|biceps-brachii)$|costal-cartilages|coracobrachialis/, 640),
  jointScene("shoulder-pull", V3([-0.12, 1.2, 0], 0.235, 180), /^msk:(clavicle|scapula|humerus|deltoid|latissimus-dorsi|teres-major|triceps-brachii|thoracic-vertebrae|lumbar-vertebrae|true-ribs|false-ribs|hip-bone|sacrum)$/, 860),
  jointScene("shoulder-blade", V3([-0.09, 1.38, 0], 0.215, 180), /^msk:(clavicle|scapula|humerus|trapezius|true-ribs|false-ribs|thoracic-vertebrae|cervical-vertebrae|atlas|axis|occipital-bone|parietal-bones|temporal-bones)$/, 860),
  jointScene("shoulder-blade-deep", V3([-0.09, 1.36, 0], 0.15, 180), /^msk:(clavicle|scapula|humerus|levator-scapulae|rhomboids|true-ribs|false-ribs|thoracic-vertebrae|cervical-vertebrae|atlas|axis)$/, 720),
  jointScene("shoulder-side", V3([-0.12, 1.3, 0], 0.15, -60), /^msk:(clavicle|scapula|serratus-anterior|true-ribs|false-ribs|sternum)$|pectoralis-minor|costal-cartilages|subclavius/, 720),
  jointScene("hip-bones", V3([-0.085, 0.885, 0], 0.14, -12), /^msk:(hip-bone|femur|sacrum)$/, 700),
  jointScene("hip-behind", V3([-0.085, 0.885, 0], 0.14, 180), /^msk:(hip-bone|femur|sacrum)$/, 700),
  jointScene("hip-socket", V3([-0.075, 0.862, 0], 0.06, -68, -8), /^msk:hip-bone$/, 580),
  jointScene("hip-ball", V3([-0.095, 0.845, -0.005], 0.06, 20), /^msk:femur$/, 580),
  jointScene("hip-inside", V3([-0.075, 0.862, 0], 0.045, -68, -8), /^msk:hip-bone$|acetabular-labrum|ligament-of-head/, 580, { tint: /acetabular-labrum/ }),
  jointScene("hip-capsule", V3([-0.09, 0.855, 0], 0.07, -20), /^msk:(hip-bone|femur)$|capsule-hip/, 640),
  jointScene("hip-ligs-front", V3([-0.09, 0.855, 0], 0.07, -20), /^msk:(hip-bone|femur)$|iliofemoral|pubofemoral|ischiofemoral/, 640, { tint: /iliofemoral|pubofemoral|ischiofemoral/ }),
  jointScene("hip-ligs-back", V3([-0.085, 0.855, 0], 0.07, 180), /^msk:(hip-bone|femur|sacrum)$|iliofemoral|pubofemoral|ischiofemoral/, 640, { tint: /iliofemoral|pubofemoral|ischiofemoral/ }),
  jointScene("hip-blood", V3([-0.09, 0.83, 0], 0.09, 8), /^msk:(hip-bone|femur)$|external-iliac-artery|femoral-artery/, 660, { tint: /artery/ }),
  jointScene("hip-blood-back", V3([-0.095, 0.835, 0], 0.075, 180), /^msk:(hip-bone|femur)$|deep-femoral-artery|medial-circumflex-femoral-artery|perforating/, 640, { tint: /arter/ }),
  jointScene("hip-nerves", V3([-0.08, 0.84, 0], 0.13, -8), /^msk:(hip-bone|femur|sacrum|lumbar-vertebrae)$|(femoral|obturator)-nerve|branch-obturator/, 720, { tint: /nerve|branch/ }),
  jointScene("hip-nerves-back", V3([-0.08, 0.86, 0], 0.13, 180), /^msk:(hip-bone|femur|sacrum)$|(sciatic|superior-gluteal|inferior-gluteal)-nerve|nerve-to-quadratus/, 720, { tint: /nerve/ }),
  jointScene("hip-flex", V3([-0.085, 0.83, 0], 0.22, -14), /^msk:(femur|hip-bone|sacrum|lumbar-vertebrae|pectineus|sartorius|rectus-femoris|tensor-fasciae-latae)$|s:(iliacus|psoas-major)/, 860),
  jointScene("hip-extend", V3([-0.085, 0.74, 0], 0.25, 180), /^msk:(femur|hip-bone|sacrum|gluteus-maximus|biceps-femoris|semitendinosus|semimembranosus|adductor-magnus|tibia|fibula)$/, 860),
  jointScene("hip-abduct", V3([-0.1, 0.89, 0], 0.14, -100), /^msk:(femur|hip-bone|sacrum|gluteus-medius|tensor-fasciae-latae)$/, 700),
  jointScene("hip-abduct-deep", V3([-0.1, 0.89, 0], 0.14, -100), /^msk:(femur|hip-bone|sacrum|gluteus-minimus)$/, 700),
  jointScene("hip-adduct", V3([-0.07, 0.68, 0], 0.24, -4), /^msk:(femur|hip-bone|sacrum|tibia|adductor-longus|adductor-magnus|pectineus|gracilis)$/, 860),
  jointScene("hip-adduct-deep", V3([-0.07, 0.68, 0], 0.24, -4), /^msk:(femur|hip-bone|sacrum|tibia|adductor-brevis|adductor-magnus)$/, 860),
  jointScene("hip-rotators", V3([-0.08, 0.855, 0], 0.085, 180), /^msk:(femur|hip-bone|sacrum|piriformis)$|gemellus|obturator-internus|quadratus-femoris/, 680),
  jointScene("hip-obturator", V3([-0.08, 0.835, 0], 0.08, -10), /^msk:(femur|hip-bone)$|obturator-externus/, 640),
];

/* ---------- movements ---------- */
/** The path a fingertip takes round the circle. */
const trail = (id: string): P3[] => Array.from({ length: 24 }, (_, i) => new Vector3(-0.27, 0.72, 0.03).applyMatrix4(rigs(poseAt(MOTIONS[id]!, i / 24))[RIG.hand]!).toArray() as P3);
/** Which way it went, where the end of the movement looks much like the start. */
const WENT: Record<string, () => Mark[]> = {
  "found:circumduction": () => [{ kind: "trail", pts: trail("circumduction") }],
  "found:elevation": () => [{ kind: "arrow", from: [-0.235, 1.37, -0.05], to: [-0.235, 1.49, -0.05] }],
  "found:depression": () => [{ kind: "arrow", from: [-0.235, 1.49, -0.05], to: [-0.235, 1.37, -0.05] }],
  "found:upward-rotation": () => [{ kind: "arrow", from: [-0.06, 1.24, -0.13], to: [-0.17, 1.27, -0.13] }],
  "found:downward-rotation": () => [{ kind: "arrow", from: [-0.17, 1.24, -0.13], to: [-0.06, 1.24, -0.13] }],
  "found:retraction": () => [{ kind: "arrow", from: [-0.17, 1.27, -0.12], to: [-0.05, 1.27, -0.14] }],
  "found:protraction": () => [{ kind: "arrow", from: [-0.05, 1.27, -0.14], to: [-0.17, 1.27, -0.12] }],
};
/** The end of each movement in the guides, and the start of those with a card for it. */
function motions(): Scene[] {
  return Object.entries(MOTIONS).flatMap(([id, m]) => {
    const at = (name: string, k: number): Scene => ({ id: name, w: 600, h: 600, view: m.view, look: skeleton(m), pose: poseAt(m, k), both: m.both, halve: m.alone, right: m.alone, over: m.over, tendons: m.tendons, without: m.without, hold: m.hold, marks: WENT[name]?.(), pull: m.pull ?? [], tight: 0.35 + 0.65 * k });
    const [a, b] = m.cards ?? [null, null];
    return [...(a ? [at(a, 0)] : []), ...(b ? [at(b, m.loop ? 0.25 : 1)] : [at(`move-${id}`, 1)])];
  });
}

/** For checking by eye: every muscle with where it starts in red and where it ends in blue. */
export const attachments = (): Scene[] => cards.filter((c) => c.origin && onBody(c.id)).map((c) => ({ ...plainly(c.id, "attach"), id: `attach-${c.id}`, mark: undefined, find: [] }));

export function scenes(): Scene[] {
  const out: Scene[] = [];
  const figure = { w: 560, h: 1300, map: true };
  const whole = { ...WHOLE, r: 0.372, wide: 1 };
  out.push(scene("body-front", whole, {}, figure), scene("body-back", { ...whole, az: 180 }, {}, figure));
  // The spine on its own, which fills from the bottom up on Progress.
  const spine = (s: Structure, role: Role, pack: Pack): Look => ({ solid: !role && pack === "body" && SPINE.includes(s.id) ? 1 : 0 });
  out.push(scene("whole-spine", { at: [0, 1.2, -0.042], r: 0.372, az: -90, el: 0, wide: 0.2 }, {}, { w: 160, h: 800, look: spine, whole: true }));
  for (const p of PLACES) if (!p.label) out.push(scene(`place-${p.id}`, p.r > 0.5 ? { ...WHOLE, wide: 1, at: [0, 1.2, 0], r: 0.33, az: p.az } : { ...ofPlace(p), r: p.r * 1.02 }, { place: p }, { w: 360, h: 360 }));
  const special = ideas();
  for (const c of cards) if (onBody(c.id) && !HAND_DRAWN.has(c.id) && !special.some((s) => s.id === c.id)) out.push(forCard(c.id));
  // The way in to Diagnose: a hand with the skin turning to glass over a pulley.
  out.push(handScene("skin", V3([-0.273, 0.795, 0.035], 0.115), /^hand:(skin|nails)$/, 720));
  out.push(...figures());
  const inFull = joints();
  out.push(...special, ...covers(), ...motions(), ...inFull, ...fronts(inFull));
  for (const [id, l] of Object.entries(LABELS)) out.push(scene(id, l.view, {}, { w: 640, h: 640, map: true, label: true, look: l.look, halve: l.halve }));
  return out;
}


const SHEETS = { sagittal: ["#d5452c", 0.62, 1.05], midsagittal: ["#d5452c", 0.62, 1.05], frontal: ["#2f78c4", 0.72, 1.05], transverse: ["#1f8a6d", 0.72, 0.62], parasagittal: ["#8a4fb0", 0.62, 1.05], oblique: ["#b8740f", 0.8, 0.8] } as const;
/** Sheets of clear colour. They're drawn after the body and hidden behind whatever is in front of them. */
function sheets(which: readonly Sheet[]) {
  const g = new Group();
  for (const k of which) {
    const [colour, w, h] = SHEETS[k];
    const shape = new PlaneGeometry(w, h);
    const m = new Mesh(shape, new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.34, side: DoubleSide, depthWrite: false }));
    const e = new LineSegments(new EdgesGeometry(shape), new LineBasicMaterial({ color: colour, transparent: true, opacity: 0.9 }));
    for (const o of [m, e]) {
      if (k === "sagittal" || k === "midsagittal" || k === "parasagittal") o.rotation.y = Math.PI / 2;
      if (k === "oblique") o.rotation.set(Math.PI / 2 - 0.3, 0.8, 0);
      if (k === "transverse") o.rotation.x = Math.PI / 2;
      o.position.set(k === "parasagittal" ? -0.07 : k === "sagittal" && which.length === 1 ? -0.11 : 0, k === "transverse" ? 1.12 : 1.27, 0);
      o.renderOrder = 50;
      g.add(o);
    }
  }
  return g;
}
/** Marks are always in front, like ink on the picture. */
function inked(list: readonly Mark[]) {
  const g = new Group();
  const ink = new MeshBasicMaterial({ color: "#1766c2", depthTest: false });
  const soft = new MeshBasicMaterial({ color: "#1766c2", depthTest: false, transparent: true, opacity: 0.42 });
  const add = (m: Mesh) => {
    m.renderOrder = 60;
    g.add(m);
    return m;
  };
  for (const m of list) {
    if (m.kind === "couch") {
      const o = new Mesh(new BoxGeometry(...m.size), new MeshBasicMaterial({ color: "#5f9a86" }));
      o.position.set(...m.at);
      g.add(o);
      continue;
    }
    if (m.kind === "trail" || m.kind === "path") {
      // A trail comes back to where it began. A path runs from one end to the other.
      const round = m.kind === "trail";
      add(new Mesh(new TubeGeometry(new CatmullRomCurve3(m.pts.map((p) => new Vector3(...p)), round), 96, round ? 0.0075 : 0.0028, 12, round), ink));
      continue;
    }
    if (m.kind === "dot" || m.kind === "patch") {
      add(new Mesh(new SphereGeometry(m.r ?? 0.018, 32, 24), m.kind === "dot" ? ink : soft)).position.set(...m.at);
      continue;
    }
    const [a, b] = [new Vector3(...m.from), new Vector3(...m.to)];
    const d = b.clone().sub(a);
    const long = d.length();
    const head = m.kind === "arrow" ? Math.min(0.06, long * 0.4) : 0;
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
    const r = m.kind === "arrow" ? Math.min(0.0085, long * 0.045) : 0.006;
    const shaft = add(new Mesh(new CylinderGeometry(r, r, long - head, 20), ink));
    shaft.position.copy(a.clone().lerp(b, (long - head) / 2 / long));
    shaft.quaternion.copy(turn);
    if (head) {
      const tip = add(new Mesh(new ConeGeometry(r * 3.1, head, 28), ink));
      tip.position.copy(b.clone().addScaledVector(d.normalize(), -head / 2));
      tip.quaternion.copy(turn);
    }
  }
  return g;
}

/* ---------- where each thing in a joint's list is ---------- */
/** How many dots of the map there are to a unit of the picture. A phone shows about as many. */
const FINE = 1.5;
/** A closed curve through the points, or straight lines between them. */
function outline(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], smooth: boolean, w: number, h: number) {
  const at = (i: number) => pts[(i + pts.length) % pts.length]!.map((v, k) => (v / 100) * (k ? h : w)) as [number, number];
  ctx.beginPath();
  ctx.moveTo(...at(0));
  for (let i = 0; i < pts.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (smooth) ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c);
    else ctx.lineTo(...c);
  }
  ctx.fill();
}
/** Which thing in the list is at each dot, counting from 1. `who` says which structure is there, and `solid` whether anything is. */
function chart(id: string, items: readonly JointItem[], w: number, h: number, who: (x: number, y: number) => string | undefined, solid: (x: number, y: number) => boolean) {
  const under = Array.from({ length: w * h }, (_, i) => who(i % w, Math.floor(i / w)));
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const found = items.flatMap((x, n) => {
    if (!x.pin) return [];
    const r: Region = REGIONS[id]?.[x.n] ?? {};
    const pin = Math.floor(x.pin[1] * h) * w + Math.floor(x.pin[0] * w);
    const drawn = r.blobs || r.cuts || r.dabs;
    ctx.clearRect(0, 0, w, h);
    for (const p of r.blobs ?? []) outline(ctx, p, true, w, h);
    for (const p of r.cuts ?? []) outline(ctx, p, false, w, h);
    for (const [px, py, far] of r.dabs ?? []) {
      ctx.beginPath();
      ctx.arc((px / 100) * w, (py / 100) * h, (far / 100) * w, 0, 7);
      ctx.fill();
    }
    const ink = ctx.getImageData(0, 0, w, h).data;
    const on = (s: string) => (r.on ? r.on.test(s) : s === under[pin]);
    const dots: number[] = [];
    for (let i = 0; i < under.length; i++) {
      const s = under[i];
      if ((s && r.ids?.test(s)) || (drawn ? ink[i * 4 + 3]! > 127 && (s ? on(s) : r.gap) : !r.ids && s && on(s))) dots.push(i);
    }
    if (dots.length < w * h * 0.0004) console.error(`${id}: ${x.n} has almost nothing to colour`);
    return [{ n: n + 1, dots }];
  });
  // Something small in front of something big is still seen.
  const map = new Uint8Array(w * h);
  for (const f of found.sort((a, b) => b.dots.length - a.dots.length)) for (const i of f.dots) map[i] = f.n;
  // The soft edge of the figure belongs to whatever it's the edge of.
  for (let turn = 0; turn < 2; turn++) {
    const was = map.slice();
    for (let i = w; i < map.length - w; i++) if (!was[i] && !under[i] && solid(i % w, Math.floor(i / w))) map[i] = was[i - 1] || was[i + 1] || was[i - w] || was[i + w] || 0;
  }
  const img = new ImageData(w, h);
  map.forEach((n, i) => img.data.set([n, n, n, 255], i * 4));
  ctx.putImageData(img, 0, 0);
  return url(c);
}

const canvas = document.querySelector("canvas")!;
let viewer: Viewer | null = null;
const SCALE = 2;
const url = (c: HTMLCanvasElement | OffscreenCanvas) => (c as HTMLCanvasElement).toDataURL("image/png");

/** The spot near a point with the most of its own bone around it. */
function inside(is: (x: number, y: number) => boolean, [x, y]: [number, number]): [number, number] {
  const ring = (px: number, py: number, r: number) => Array.from({ length: 12 }, (_, i) => is(px + r * Math.cos((i * Math.PI) / 6), py + r * Math.sin((i * Math.PI) / 6))).filter(Boolean).length;
  const good = (px: number, py: number) => (is(px, py) ? ring(px, py, 6) + ring(px, py, 12) : -1);
  let best: [number, number, number] = [x, y, good(x, y)];
  for (const r of [5, 10, 15]) for (let i = 0; i < 12 && best[2] < 24; i++) {
    const [px, py] = [x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6)];
    const g = good(px, py) - r * 0.1;
    if (g > best[2]) best = [px, py, g];
  }
  return [best[0], best[1]];
}

type Aimed = Viewer & { aim(v: View): void };
/** What to say about where a picture is, and where to mark it on the small figure, as shares of that. */
function told(viewer: Viewer, id: string, view: View) {
  const v = viewer as unknown as Aimed;
  const az = turned(view.az);
  const [w, h] = [FIGURE.w, FIGURE.h];
  v.resize(w, h, { top: 0, right: 0, bottom: 0, left: 0 });
  v.setPose({});
  v.aim(figureView(az));
  const [x, y] = v.project(view.at);
  const [, edge] = v.project([view.at[0], view.at[1] + view.r, view.at[2]]);
  return { say: saying(id, view), az, at: [+(x / w).toFixed(3), +(y / h).toFixed(3)], r: +((y - edge) / h).toFixed(3) };
}
export async function shoot(ids: string[]) {
  viewer ??= new Viewer(canvas, WHOLE, true);
  const v = viewer as unknown as Viewer & { draw(t: number): void; view: View; goal: View; read(x: number, y: number, w: number, h: number, s: number): Uint8Array; who(d: Uint8Array, i: number): Structure | null; setPose(p: Pose): void; scene: World; shared: Record<string, { value: unknown }>; makeStrands(id: string, most: number): unknown[]; drawStrands(list: unknown[], tight: number): void };
  v.glass();
  await Promise.all(packs.map((p) => v.load(p)));
  const kinds = [v.shared.uKind!.value, v.shared.uShade!.value] as Color[][];
  // Pale, so that a colour laid over it comes out true, with just enough left to tell muscle from bone.
  const pale = [hex("#f3eee4"), hex("#b8aea2")].map((to, i) => kinds[i]!.map((c) => c.clone().lerp(to, 0.84)));
  const list = [...scenes(), ...attachments()];
  const out = [];
  for (const id of ids) {
    const s = list.find((x) => x.id === id)!;
    canvas.style.cssText = `width:${s.w}px;height:${s.h}px`;
    v.resize(s.w, s.h, { top: 0, right: 0, bottom: 0, left: 0 });
    v.renderer.setPixelRatio(SCALE);
    v.renderer.setSize(s.w, s.h, false);
    v.view = { ...s.view };
    v.goal = { ...s.view };
    v.over = !!s.over;
    v.halve(!!s.halve, s.label || s.right);
    v.play([], null);
    v.tendons(s.tendons ?? [], s.without);
    v.ledge(s.hold ? PRESS : null);
    v.setPose(s.pose ?? {});
    v.setLook(s.look, true);
    [v.shared.uKind!.value, v.shared.uShade!.value] = s.items ? pale : kinds;
    v.shared.uJoint!.value = hex(s.lit ? LIT : TEAL);
    v.mark(s.around1 ? [] : (s.around ?? []));
    const extra = (s.sheets || s.marks) && new Group().add(sheets(s.sheets ?? []), inked(s.marks ?? []));
    v.both(!!s.both);
    if (extra) v.scene.add(extra);
    if (s.pull?.length) v.drawStrands(s.pull.flatMap((m) => v.makeStrands(m, s.pull!.length > 1 ? 6 : 9)), s.tight!);
    v.draw(performance.now());
    let png = url(canvas);
    if (s.around1) {
      // The colour spreads through the air to whatever is near, so only the bone it's about is taken from the coloured picture.
      const c = document.createElement("canvas");
      [c.width, c.height] = [canvas.width, canvas.height];
      const ctx = c.getContext("2d")!;
      ctx.drawImage(canvas, 0, 0);
      const plain = ctx.getImageData(0, 0, c.width, c.height);
      v.mark(s.around!);
      v.draw(performance.now());
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(canvas, 0, 0);
      const lit = ctx.getImageData(0, 0, c.width, c.height).data;
      const d = v.read(0, 0, s.w, s.h, SCALE);
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (v.who(d, ((c.height - 1 - y) * c.width + x) * 4)?.id === s.around1) for (let k = 0, i = (y * c.width + x) * 4; k < 4; k++) plain.data[i + k] = lit[i + k]!;
      ctx.putImageData(plain, 0, 0);
      png = url(c);
    }
    if (extra) v.scene.remove(extra);
    const spots = v.spots();
    // A nerve's pointer goes on the nerve itself, not on its biggest branch.
    const own = structureById.get(s.id)?.all && spots.find((x) => x.id === s.id);
    const mine = own || spots.filter((x) => s.find?.includes(x.id)).sort((a, b) => b.size - a.size)[0];
    const up = v.project([s.view.at[0], s.view.at[1] + 0.01, s.view.at[2]]);
    const here = v.project(s.view.at);
    const end = s.end && v.attachment(...s.end);
    const at = end ? v.project(end.at) : s.mark ? v.project(s.mark) : mine ? [mine.x, mine.y] : null;
    const targets: Record<string, [number, number]> = {};
    if (s.label) {
      const seen = v.read(0, 0, s.w, s.h, 1);
      const at = (x: number, y: number) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? null : v.who(seen, ((s.h - 1 - Math.floor(y)) * s.w + Math.floor(x)) * 4));
      const put = (key: string, x: number, y: number) => x > s.w * 0.04 && x < s.w * 0.96 && y > s.h * 0.04 && y < s.h * 0.96 && (targets[key] = [+(x / s.w).toFixed(4), +(y / s.h).toFixed(4)]);
      for (const x of spots) if (x.size > (x.id in { "msk:mcl": 1, "msk:lcl": 1, "msk:atfl": 1, "msk:scaphoid": 1 } ? 0.0004 : 0.006) && !DROP[s.id]?.test(x.id)) put(x.id, x.x, x.y);
      const a = (s.view.az * Math.PI) / 180;
      for (const m of landmarks) {
        if (DROP[s.id]?.test(m.id)) continue;
        // A bump is on the edge of its bone by nature, so the pointer goes just inside.
        const [x, y] = inside((px, py) => at(px, py) === boneOf(m.id), v.project(m.at));
        if (cards.some((c) => c.id === m.id) && m.n[0] * Math.sin(a) + m.n[2] * Math.cos(a) > 0.05 && v.pick(x, y, 2) === boneOf(m.id)) put(m.id, x, y);
      }
    }
    Object.assign(targets, AIM[s.id]);
    let map = null;
    if (s.map) {
      const d = v.read(0, 0, s.w, s.h, 1);
      const names: string[] = [];
      const c = document.createElement("canvas");
      [c.width, c.height] = [s.w, s.h];
      const img = new ImageData(s.w, s.h);
      for (let y = 0; y < s.h; y++)
        for (let x = 0; x < s.w; x++) {
          const got = v.who(d, ((s.h - 1 - y) * s.w + x) * 4)?.id;
          let n = 0;
          if (got) {
            n = names.indexOf(got) + 1;
            if (!n) n = names.push(got);
          }
          img.data.set([n, n, n, 255], (y * s.w + x) * 4);
        }
      c.getContext("2d")!.putImageData(img, 0, 0);
      map = { png: url(c), ids: names };
    }
    if (s.items) {
      const [w, h] = [s.w * FINE, s.h * FINE];
      const d = v.read(0, 0, s.w, s.h, FINE);
      const c = document.createElement("canvas");
      [c.width, c.height] = [w, h];
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(canvas, 0, 0, w, h);
      const seen = ctx.getImageData(0, 0, w, h).data;
      map = { png: chart(id, s.items, w, h, (x, y) => v.who(d, ((h - 1 - y) * w + x) * 4)?.id, (x, y) => seen[(y * w + x) * 4 + 3]! > 8) };
    }
    out.push({ from: s.told ? told(v, id, s.view) : null, metre: Math.hypot(up[0]! - here[0]!, up[1]! - here[1]!) * 100, view: s.view, whole: !!s.whole, id, w: s.w, h: s.h, png, map, quarter: s.quarter ?? 0, targets: s.label ? targets : null, at: at && [+(at[0]! / s.w).toFixed(4), +(at[1]! / s.h).toFixed(4)], seen: mine?.size ?? null });
  }
  [v.shared.uKind!.value, v.shared.uShade!.value] = kinds;
  return out;
}
