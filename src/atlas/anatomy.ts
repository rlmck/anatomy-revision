import { jointById } from "./joints";
import { type MoveName, RIG } from "./moves";
import { CRANIUM, FACE, landmarkById, type Pack, SKULL, type Structure, structureById, structures } from "./structures";

/** Cards about several structures at once, or about where some meet. Everything listed is drawn together. */
const arms = ["msk:clavicle", "msk:scapula", "msk:humerus", "msk:radius", "msk:ulna", "msk:scaphoid", "msk:metacarpals", "s:phalanges-hand", "msk:capitate", "msk:hamate", "msk:lunate", "msk:pisiform", "msk:trapezium", "msk:trapezoid", "msk:triquetrum"];
const legs = ["msk:hip-bone", "msk:femur", "msk:patella", "msk:tibia", "msk:fibula", "msk:talus", "msk:calcaneus", "msk:metatarsals", "s:phalanges-foot", "s:cuneiforms", "s:cuboid-bone", "s:navicular-bone", "s:sesamoids-foot"];
const lobes = ["neuro:frontal-lobe", "neuro:primary-motor-cortex", "neuro:parietal-lobe", "neuro:primary-somatosensory-cortex", "neuro:temporal-lobe", "neuro:occipital-lobe", "s:insula", "s:limbic-lobe"];
const stem = ["neuro:midbrain", "neuro:pons", "neuro:medulla-oblongata"];
const inPack = (p: Pack) => structures.filter((s) => s.at[p]).map((s) => s.id);

export const GROUPS: Record<string, readonly string[]> = {
  "msk:rotator-cuff": ["msk:supraspinatus", "msk:infraspinatus", "msk:teres-minor", "msk:subscapularis"],
  "msk:glenohumeral-joint": ["msk:humerus", "msk:scapula", "s:glenoid-labrum"],
  "msk:acromioclavicular-joint": ["msk:clavicle", "msk:scapula", "s:acromioclavicular-ligament", "s:articular-capsule-of-acromioclavicular-joint", "s:articular-disc-of-acromioclavicular-joint"],
  "msk:scapulothoracic-joint": ["msk:scapula", "msk:true-ribs", "msk:false-ribs"],
  "msk:wrist-flexors": ["s:flexor-carpi-radialis", "s:flexor-carpi-ulnaris", "s:palmaris-longus"],
  "msk:wrist-extensors": ["s:extensor-carpi-radialis-longus", "s:extensor-carpi-radialis-brevis", "s:extensor-carpi-ulnaris"],
  "msk:thenar-muscles": ["msk:abductor-pollicis-brevis", "msk:flexor-pollicis-brevis", "msk:opponens-pollicis"],
  "msk:pes-anserinus": ["msk:sartorius", "msk:gracilis", "msk:semitendinosus"],
  "msk:medial-longitudinal-arch": ["msk:calcaneus", "msk:talus", "s:navicular-bone", "s:cuneiforms", "msk:metatarsals"],
  "msk:carpal-tunnel": ["s:flexor-retinaculum-wrist", "neuro:median-nerve"],
  "msk:hip-joint": ["msk:hip-bone", "msk:femur"],
  "msk:iliopsoas": ["s:iliacus", "s:psoas-major"],
  "msk:hip-adductors": ["msk:adductor-longus", "msk:adductor-brevis", "msk:adductor-magnus", "msk:pectineus", "msk:gracilis"],
  "msk:quadriceps": ["msk:rectus-femoris", "msk:vastus-lateralis", "msk:vastus-medialis", "msk:vastus-intermedius"],
  "msk:hamstrings": ["msk:biceps-femoris", "msk:semitendinosus", "msk:semimembranosus"],
  "msk:knee-joint": ["msk:femur", "msk:tibia", "msk:patella", "msk:medial-meniscus", "msk:lateral-meniscus"],
  "msk:patellofemoral-joint": ["msk:patella", "msk:femur"],
  "msk:talocrural-joint": ["msk:tibia", "msk:fibula", "msk:talus"],
  "msk:subtalar-joint": ["msk:talus", "msk:calcaneus"],
  "msk:erector-spinae": ["s:iliocostalis", "s:longissimus", "s:spinalis"],
  "msk:axial-skeleton": [...SKULL, "s:nasal-cartilages", "s:hyoid", "msk:atlas", "msk:axis", "msk:cervical-vertebrae", "msk:thoracic-vertebrae", "msk:lumbar-vertebrae", "msk:sacrum", "s:coccyx", "msk:sternum", "msk:true-ribs", "msk:false-ribs", "msk:floating-ribs", "s:costal-cartilages"],
  "msk:appendicular-skeleton": [...arms, ...legs],
  "found:cervical": ["msk:atlas", "msk:axis", "msk:cervical-vertebrae"],
  "found:thoracic": ["msk:thoracic-vertebrae"],
  "found:lumbar": ["msk:lumbar-vertebrae"],
  "found:sacral": ["msk:sacrum"],
  "found:brachial": ["msk:humerus"],
  "found:femoral": ["msk:femur"],
  "neuro:cerebrum": lobes,
  "neuro:brainstem": stem,
  "neuro:central-nervous-system": [...lobes, "neuro:cerebellum", ...stem, "neuro:thalamus", "neuro:hypothalamus", "neuro:basal-ganglia", "neuro:corpus-callosum", "neuro:spinal-cord"],
  "neuro:peripheral-nervous-system": inPack("nerves"),
  "neuro:brachial-plexus": ["s:roots-brachial-plexus", "s:upper-trunk", "s:middle-trunk", "s:lower-trunk", "s:divisions-brachial-plexus", "s:posterior-cord"],
  "neuro:dorsal-root": ["s:spinal-roots-dorsal"],
  "neuro:ventral-root": ["s:spinal-roots-ventral"],
  "neuro:lumbar-plexus": ["neuro:femoral-nerve", "neuro:obturator-nerve", "s:genitofemoral-nerve", "s:ilio-inguinal-nerve", "s:iliohypogastric-nerve", "s:lateral-femoral-cutaneous-nerve"],
  "neuro:sacral-plexus": ["neuro:sciatic-nerve", "s:superior-gluteal-nerve", "s:pudendal-nerve", "s:posterior-femoral-cutaneous-nerve", "s:nerve-to-piriformis"],
  "cardio:right-lung": ["s:right-upper-lobe", "s:right-middle-lobe", "s:right-lower-lobe"],
  "cardio:left-lung": ["s:left-upper-lobe", "s:left-lower-lobe"],
  "cardio:accessory-muscles-of-breathing": ["msk:sternocleidomastoid", "msk:scalenes", "msk:pectoralis-minor"],
  "cardio:radial-pulse": ["s:radial-artery"],
  "msk:muscles-of-mastication": ["s:temporalis", "s:masseter", "s:pterygoids"],
  "msk:muscles-of-facial-expression": ["s:frontalis", "s:orbicularis-oculi", "s:orbicularis-oris", "s:zygomaticus-major", "s:zygomaticus-minor", "s:bucinator", "s:risorius", "s:levator-labii-superioris", "s:levator-anguli-oris", "s:levator-nasolabialis", "s:depressor-anguli-oris", "s:depressor-labii-inferioris", "s:mentalis", "s:nasalis", "s:procerus", "s:corrugator-supercilii"],
  "msk:tarsal-tunnel": ["s:flexor-retinaculum-of-ankle", "neuro:tibial-nerve", "msk:tibialis-posterior", "msk:flexor-digitorum-longus", "msk:flexor-hallucis-longus"],
  "cardio:atrioventricular-valves": ["cardio:tricuspid-valve", "cardio:mitral-valve"],
  "cardio:semilunar-valves": ["cardio:aortic-valve", "cardio:pulmonary-valve"],
  "cardio:myocardium": ["cardio:left-ventricle", "cardio:right-ventricle"],
};

/** Parts the model draws separately that belong to a bigger one. */
const WITH: Record<string, readonly string[]> = {
  "msk:cervical-vertebrae": ["msk:atlas", "msk:axis"],
  "msk:multifidus": ["s:rotatores"],
  "neuro:frontal-lobe": ["neuro:primary-motor-cortex"],
  "neuro:parietal-lobe": ["neuro:primary-somatosensory-cortex"],
};

/** What comes off each nerve and vessel, in the order the model lists it. */
const OFF = new Map<string, Structure[]>();
for (const s of structures) if (s.from) OFF.set(s.from, [...(OFF.get(s.from) ?? []), s]);
export const branchesOf = (id: string): readonly Structure[] => OFF.get(id) ?? [];
/** A nerve with the branches its card covers. */
export const withBranches = (s: Structure): Structure[] => [s, ...branchesOf(s.id).filter((b) => b.whole).flatMap(withBranches)];

/** The structures a card or a part is about. Empty if there's nothing to point at. */
export const partsOf = (id: string): Structure[] => {
  const own = structureById.get(id);
  return [...new Set([...(own ? [own] : []), ...(WITH[id] ?? GROUPS[id] ?? jointById.get(id)?.bones ?? []).flatMap((x) => structureById.get(x) ?? [])].flatMap(withBranches))];
};
/** Nerves, but not the lobes and other parts of the brain. */
export const isNerve = (s: Structure) => s.kind === "nerve" && (!!s.at.nerves || /-nerve$|spinal-cord/.test(s.id));
export const isVessel = (s: Structure) => (s.kind === "artery" || s.kind === "vein") && !/atrium|ventricle/.test(s.id);
/** What can be picked out in a region, each with a switch of its own. */
export type Sort = "muscles" | "bones" | "joints" | "nerves" | "vessels";
export type Sorts = ReadonlySet<Sort>;
/** Whether something is of a sort that's switched on. Joints aren't structures, so they're looked after separately. */
export const shownBy = (s: Structure, on: Sorts) =>
  (on.has("muscles") && (s.kind === "muscle" || s.kind === "tendon")) || (on.has("bones") && s.kind === "bone") || (on.has("nerves") && isNerve(s)) || (on.has("vessels") && isVessel(s));
export const onBody = (id: string) => partsOf(id).length > 0 || landmarkById.has(id);

/** The bone each named bump or hollow is on. */
const ON: Record<string, string> = {
  "msk:acromion": "msk:scapula", "msk:coracoid-process": "msk:scapula", "msk:glenoid-fossa": "msk:scapula", "s:spine-of-scapula": "msk:scapula", "s:inferior-angle": "msk:scapula", "s:superior-angle": "msk:scapula", "s:medial-border-scapula": "msk:scapula", "s:supraspinous-fossa": "msk:scapula", "s:infraspinous-fossa": "msk:scapula", "s:subscapular-fossa": "msk:scapula",
  "msk:greater-tubercle": "msk:humerus", "s:lesser-tubercle": "msk:humerus", "s:head-of-humerus": "msk:humerus", "s:surgical-neck": "msk:humerus", "msk:bicipital-groove": "msk:humerus", "s:deltoid-tuberosity": "msk:humerus", "s:radial-groove": "msk:humerus", "msk:medial-epicondyle": "msk:humerus", "msk:lateral-epicondyle": "msk:humerus",
  "msk:olecranon": "msk:ulna", "s:head-of-radius": "msk:radius", "s:radial-tuberosity": "msk:radius", "s:radial-styloid": "msk:radius",
  "msk:ilium": "msk:hip-bone", "msk:ischium": "msk:hip-bone", "msk:pubis": "msk:hip-bone", "msk:acetabulum": "msk:hip-bone", "msk:asis": "msk:hip-bone", "s:aiis": "msk:hip-bone", "s:iliac-crest": "msk:hip-bone", "msk:ischial-tuberosity": "msk:hip-bone",
  "msk:greater-trochanter": "msk:femur", "s:lesser-trochanter": "msk:femur", "s:head-of-femur": "msk:femur", "s:neck-of-femur": "msk:femur", "s:linea-aspera": "msk:femur", "s:medial-condyle-femur": "msk:femur", "s:lateral-condyle-femur": "msk:femur",
  "msk:tibial-tuberosity": "msk:tibia", "msk:medial-malleolus": "msk:tibia", "s:head-of-fibula": "msk:fibula", "msk:lateral-malleolus": "msk:fibula",
};
/** What the atlas says about a bone of the skull, and the others in its half. From the US National Cancer Institute's training pages. */
export const skullBone = (id: string): { what: string; group: string; others: readonly string[] } | null => {
  const half = CRANIUM.includes(id) ? (["cranium", CRANIUM, 8] as const) : FACE.includes(id) ? (["face", FACE, 14] as const) : null;
  if (!half) return null;
  const [group, all, n] = half;
  const pair = !/^msk:(frontal|occipital|sphenoid|ethmoid|vomer|mandible)/.test(id);
  return { what: pair ? `A pair of bones, two of the ${n} in the ${group}` : `One of the ${n} bones of the ${group}`, group, others: all.filter((x) => x !== id) };
};
export const boneOf = (mark: string) => structureById.get(ON[mark] ?? "");

/** The nerve on each muscle's card, where the model has it. */
export const NERVES: Record<string, readonly string[]> = {
  "msk:deltoid": ["neuro:axillary-nerve"],
  "msk:teres-minor": ["neuro:axillary-nerve"],
  "msk:supraspinatus": ["s:suprascapular-nerve"],
  "msk:infraspinatus": ["s:suprascapular-nerve"],
  "msk:rotator-cuff": ["s:suprascapular-nerve", "neuro:axillary-nerve", "s:upper-subscapular-nerve", "s:lower-subscapular-nerve"],
  "msk:subscapularis": ["s:upper-subscapular-nerve", "s:lower-subscapular-nerve"],
  "msk:teres-major": ["s:lower-subscapular-nerve"],
  "msk:trapezius": ["neuro:accessory-nerve"],
  "msk:serratus-anterior": ["s:long-thoracic-nerve"],
  "msk:rhomboids": ["s:dorsal-scapular-nerve"],
  "msk:levator-scapulae": ["s:dorsal-scapular-nerve"],
  "msk:latissimus-dorsi": ["s:thoracodorsal-nerve"],
  "msk:pectoralis-major": ["s:lateral-pectoral-nerve", "s:medial-pectoral-nerve"],
  "msk:biceps-brachii": ["neuro:musculocutaneous-nerve"],
  "msk:brachialis": ["neuro:musculocutaneous-nerve"],
  "msk:brachioradialis": ["neuro:radial-nerve"],
  "msk:triceps-brachii": ["neuro:radial-nerve"],
  "msk:supinator": ["s:deep-branch-radial"],
  "msk:pronator-teres": ["neuro:median-nerve"],
  "msk:wrist-flexors": ["neuro:median-nerve", "neuro:ulnar-nerve"],
  "msk:wrist-extensors": ["neuro:radial-nerve"],
  "msk:flexor-digitorum-superficialis": ["neuro:median-nerve"],
  "msk:flexor-digitorum-profundus": ["s:anterior-interosseous-nerve", "neuro:ulnar-nerve"],
  "msk:thenar-muscles": ["neuro:median-nerve", "neuro:ulnar-nerve"],
  "msk:iliopsoas": ["neuro:femoral-nerve"],
  "msk:gluteus-medius": ["s:superior-gluteal-nerve"],
  "msk:gluteus-minimus": ["s:superior-gluteal-nerve"],
  "msk:tensor-fasciae-latae": ["s:superior-gluteal-nerve"],
  "msk:piriformis": ["s:nerve-to-piriformis"],
  "msk:lumbricals": ["neuro:median-nerve", "neuro:ulnar-nerve"],
  "msk:palmar-interossei": ["neuro:ulnar-nerve"],
  "msk:dorsal-interossei": ["neuro:ulnar-nerve"],
  "msk:hip-adductors": ["neuro:obturator-nerve"],
  "msk:adductor-longus": ["neuro:obturator-nerve"],
  "msk:adductor-brevis": ["neuro:obturator-nerve"],
  "msk:adductor-magnus": ["neuro:obturator-nerve", "neuro:sciatic-nerve"],
  "msk:pectineus": ["neuro:femoral-nerve"],
  "msk:gracilis": ["neuro:obturator-nerve"],
  "msk:popliteus": ["neuro:tibial-nerve"],
  "msk:sartorius": ["neuro:femoral-nerve"],
  "msk:rectus-femoris": ["neuro:femoral-nerve"],
  "msk:quadriceps": ["neuro:femoral-nerve"],
  "msk:vastus-lateralis": ["neuro:femoral-nerve"],
  "msk:vastus-medialis": ["neuro:femoral-nerve"],
  "msk:vastus-intermedius": ["neuro:femoral-nerve"],
  "msk:opponens-pollicis": ["neuro:median-nerve"],
  "msk:abductor-pollicis-brevis": ["neuro:median-nerve"],
  "msk:flexor-pollicis-brevis": ["neuro:median-nerve", "neuro:ulnar-nerve"],
  "msk:fibularis-brevis": ["neuro:superficial-fibular-nerve"],
  "msk:extensor-hallucis-longus": ["neuro:deep-fibular-nerve"],
  "msk:extensor-digitorum-longus": ["neuro:deep-fibular-nerve"],
  "msk:flexor-digitorum-longus": ["neuro:tibial-nerve"],
  "msk:flexor-hallucis-longus": ["neuro:tibial-nerve"],
  "msk:pectoralis-minor": ["s:medial-pectoral-nerve", "s:lateral-pectoral-nerve"],
  "msk:sternocleidomastoid": ["neuro:accessory-nerve"],
  "msk:hamstrings": ["neuro:sciatic-nerve", "neuro:tibial-nerve", "neuro:common-fibular-nerve"],
  "msk:biceps-femoris": ["neuro:sciatic-nerve", "neuro:tibial-nerve", "neuro:common-fibular-nerve"],
  "msk:semitendinosus": ["neuro:sciatic-nerve", "neuro:tibial-nerve"],
  "msk:semimembranosus": ["neuro:sciatic-nerve", "neuro:tibial-nerve"],
  "msk:gastrocnemius": ["neuro:tibial-nerve"],
  "msk:soleus": ["neuro:tibial-nerve"],
  "msk:tibialis-posterior": ["neuro:tibial-nerve"],
  "msk:tibialis-anterior": ["neuro:deep-fibular-nerve"],
  "msk:fibularis-longus": ["neuro:superficial-fibular-nerve"],
  "msk:rectus-abdominis": ["s:intercostal-nerves"],
  "msk:external-oblique": ["s:intercostal-nerves"],
  "msk:internal-oblique": ["s:intercostal-nerves", "s:iliohypogastric-nerve", "s:ilio-inguinal-nerve"],
  "msk:transversus-abdominis": ["s:intercostal-nerves", "s:iliohypogastric-nerve", "s:ilio-inguinal-nerve"],
  "msk:quadratus-lumborum": ["s:iliohypogastric-nerve", "s:ilio-inguinal-nerve"],
  "msk:pelvic-floor": ["s:pudendal-nerve"],
  "cardio:external-intercostals": ["s:intercostal-nerves"],
  "cardio:internal-intercostals": ["s:intercostal-nerves"],
};

/**
 * Bones each end of a muscle is on, for muscles the model gives no patch for, so their strands still go with the bones.
 * near: the groups of bones to look for. rides: the group it moves with, if not the same one. Numbers are from RIG.
 */
interface Grip {
  near: readonly number[];
  rides?: number;
  /** Its end stops well short of the bone, as with a muscle that ends in a long band. */
  far?: boolean;
  /** Only these bones, where the muscle lies against others that it isn't attached to, and how close to them, in metres. */
  only?: RegExp;
  within?: number;
}
const on = (...near: number[]): Grip => ({ near });
export const GRIPS: Record<string, readonly [origin: Grip | null, insertion: Grip | null]> = {
  "msk:rhomboids": [{ near: [RIG.spine], only: /vertebrae/, within: 0.012 }, null],
  "msk:latissimus-dorsi": [{ near: [RIG.spine, RIG.still], only: /vertebrae|hip-bone/, within: 0.012 }, on(RIG.humerus)],
  "msk:teres-major": [null, on(RIG.humerus)],
  "s:flexor-carpi-radialis": [null, on(RIG.hand)],
  "s:palmaris-longus": [null, on(RIG.hand)],
  "s:extensor-carpi-ulnaris": [null, on(RIG.hand)],
  "msk:abductor-pollicis-brevis": [on(RIG.hand), on(RIG.thumb)],
  "msk:flexor-pollicis-brevis": [on(RIG.hand), on(RIG.thumb)],
  "msk:opponens-pollicis": [null, on(RIG.thumb)],
  "s:psoas-major": [on(RIG.spine), null],
  "msk:gluteus-minimus": [null, on(RIG.femur)],
  "msk:tensor-fasciae-latae": [null, { near: [RIG.shank], rides: RIG.femur, far: true }],
  "msk:piriformis": [null, on(RIG.femur)],
  "msk:adductor-brevis": [on(RIG.still), on(RIG.femur)],
  "msk:pectineus": [null, on(RIG.femur)],
  "msk:tibialis-posterior": [null, on(RIG.foot)],
  "msk:fibularis-longus": [null, on(RIG.foot)],
};

/** Muscles that start or end in more than one place, which each get a word of their own: what it is, and about where. */
const startsAt = (a: readonly [string, Point], ...rest: (readonly [string, Point])[]) => [a, ...rest].map(([name, at]) => ({ role: 1 as const, name: `Origin: ${name}`, at }));
type Point = readonly [number, number, number];
const KNEECAP_AND_SHIN = [{ role: 2 as const, name: "Insertion: patella", at: [-0.086, 0.458, 0.012] as Point }, { role: 2 as const, name: "Insertion: tibia", at: [-0.084, 0.393, 0.002] as Point }];
export const SPLIT: Record<string, readonly { role: 1 | 2; name: string; at: Point }[]> = {
  "msk:biceps-brachii": startsAt(["long head", [-0.144, 1.395, -0.036]], ["short head", [-0.138, 1.391, -0.003]]),
  "msk:triceps-brachii": startsAt(["long head", [-0.152, 1.359, -0.043]], ["lateral head", [-0.196, 1.301, -0.039]], ["medial head", [-0.205, 1.209, -0.044]]),
  "msk:pronator-teres": startsAt(["humeral head", [-0.194, 1.111, -0.032]], ["ulnar head", [-0.209, 1.076, -0.031]]),
  "msk:supinator": startsAt(["humerus", [-0.247, 1.109, -0.042]], ["ulna", [-0.23, 1.065, -0.041]]),
  "msk:flexor-digitorum-superficialis": startsAt(["humerus", [-0.192, 1.107, -0.031]], ["radius", [-0.245, 1.032, -0.015]]),
  "msk:biceps-femoris": startsAt(["long head", [-0.061, 0.814, -0.052]], ["short head", [-0.096, 0.635, -0.019]]),
  "msk:gastrocnemius": startsAt(["medial head", [-0.057, 0.492, -0.026]], ["lateral head", [-0.106, 0.48, -0.034]]),
  "msk:rectus-femoris": KNEECAP_AND_SHIN,
  "msk:quadriceps": KNEECAP_AND_SHIN,
};
/** Places on a muscle's card that the model has no patch for, so nobody takes what's coloured for all of it. An end with no patch at all is said without being listed here. */
export const UNMARKED: Record<string, string> = {
  "msk:biceps-brachii": "the bicipital aponeurosis",
  "msk:trapezius": "the nuchal ligament and spinous processes",
  "msk:latissimus-dorsi": "the spinous processes, thoracolumbar fascia and lower ribs",
  "msk:pectoralis-major": "the external oblique aponeurosis",
  "msk:supinator": "the elbow ligaments",
  "msk:wrist-flexors": "the insertions of radialis and palmaris, and ulnaris on the hamate and 5th metacarpal",
  "msk:wrist-extensors": "the insertion of ulnaris",
  "msk:thenar-muscles": "the origins of abductor and flexor",
  "msk:flexor-digitorum-superficialis": "the coronoid process",
  "msk:iliopsoas": "the origin of psoas major",
  "msk:gluteus-maximus": "the sacrum, sacrotuberous ligament and iliotibial tract",
  "msk:hip-adductors": "adductor brevis and the insertion of pectineus",
  "msk:rectus-femoris": "the rim of the acetabulum",
  "msk:external-oblique": "the linea alba and pubic tubercle",
  "msk:internal-oblique": "the thoracolumbar fascia, inguinal ligament, linea alba and pubis",
  "msk:transversus-abdominis": "the costal cartilages, thoracolumbar fascia and inguinal ligament",
};

/** The actions on each muscle's card that the skeleton can show, main one first. */
export const ACTIONS: Record<string, readonly MoveName[]> = {
  "msk:deltoid": ["abductArm", "flexArm", "extendArm"],
  "msk:supraspinatus": ["abductArm"],
  "msk:infraspinatus": ["lateralArm"],
  "msk:teres-minor": ["lateralArm"],
  "msk:rotator-cuff": ["lateralArm", "medialArm", "abductArm"],
  "msk:subscapularis": ["medialArm", "adductArm"],
  "msk:trapezius": ["elevateScapula", "retractScapula", "depressScapula", "turnScapulaUp"],
  "msk:serratus-anterior": ["protractScapula", "turnScapulaUp"],
  "msk:rhomboids": ["retractScapula", "elevateScapula"],
  "msk:latissimus-dorsi": ["extendArm", "adductArm", "medialArm"],
  "msk:teres-major": ["extendArm", "adductArm", "medialArm"],
  "msk:pectoralis-major": ["adductArm", "medialArm", "flexArm"],
  "msk:levator-scapulae": ["elevateScapula"],
  "msk:biceps-brachii": ["supinate", "flexElbow"],
  "msk:brachialis": ["flexElbow"],
  "msk:brachioradialis": ["flexElbow", "thumbUp"],
  "msk:triceps-brachii": ["extendElbow", "extendArm", "adductArm"],
  "msk:supinator": ["supinate"],
  "msk:pronator-teres": ["pronate", "flexElbow"],
  "msk:wrist-flexors": ["flexWrist"],
  "msk:wrist-extensors": ["extendWrist"],
  "msk:thenar-muscles": ["opposeThumb"],
  "msk:iliopsoas": ["flexHip"],
  "msk:gluteus-maximus": ["extendHip", "lateralHip"],
  "msk:gluteus-medius": ["abductHip", "medialHip"],
  "msk:gluteus-minimus": ["abductHip", "medialHip"],
  "msk:tensor-fasciae-latae": ["flexHip", "abductHip", "medialHip"],
  "msk:piriformis": ["lateralHip"],
  "msk:hip-adductors": ["adductHip"],
  "msk:adductor-longus": ["adductHip"],
  "msk:adductor-brevis": ["adductHip"],
  "msk:adductor-magnus": ["adductHip", "extendHip"],
  "msk:pectineus": ["adductHip", "flexHip"],
  "msk:gracilis": ["adductHip", "flexKnee"],
  "msk:sartorius": ["flexHip", "abductHip", "lateralHip", "flexKnee"],
  "msk:rectus-femoris": ["extendKnee", "flexHip"],
  "msk:quadriceps": ["extendKnee"],
  "msk:hamstrings": ["flexKnee", "extendHip"],
  "msk:biceps-femoris": ["flexKnee", "extendHip"],
  "msk:semitendinosus": ["extendHip", "flexKnee"],
  "msk:semimembranosus": ["extendHip", "flexKnee"],
  "msk:gastrocnemius": ["plantarflex", "flexKnee"],
  "msk:soleus": ["plantarflex"],
  "msk:tibialis-anterior": ["dorsiflex", "invert"],
  "msk:tibialis-posterior": ["invert", "plantarflex"],
  "msk:fibularis-longus": ["evert", "plantarflex"],
  "msk:rectus-abdominis": ["flexTrunk"],
  "msk:external-oblique": ["bendTrunk", "turnTrunkAway"],
  "msk:internal-oblique": ["bendTrunk", "turnTrunkSame"],
  "msk:erector-spinae": ["extendTrunk", "bendTrunk"],
  "msk:quadratus-lumborum": ["bendTrunk"],
};

/* ---------- places ---------- */

export interface Place {
  id: string;
  name: string;
  topics: readonly string[];
  /** What to load for it. */
  packs: readonly Pack[];
  at: [number, number, number];
  r: number;
  az: number;
  el?: number;
  /** The names of the layers that can be peeled back to, by the layer they begin at. */
  peel: readonly [layer: number, name: string][];
  /** Where its label points on the whole figure. The organs are chosen from a row of their own. */
  label?: { at: [number, number, number]; side: "left" | "right" };
}
const MUSCLES: Place["peel"] = [[1, "Surface"], [2, "Under"], [3, "Deep"], [4, "Skeleton"]];

export const PLACES: readonly Place[] = [
  { id: "head", name: "Head and neck", topics: ["cranial", "skull"], packs: ["body"], at: [0, 1.57, 0.01], r: 0.17, az: -28, peel: MUSCLES, label: { at: [-0.05, 1.6, 0.07], side: "left" } },
  { id: "shoulder", name: "Shoulder", topics: ["shoulder"], packs: ["body"], at: [-0.12, 1.345, -0.02], r: 0.19, az: 180, peel: MUSCLES, label: { at: [0.17, 1.39, 0.03], side: "right" } },
  { id: "chest", name: "Chest and abdomen", topics: ["trunk", "lung"], packs: ["body"], at: [0, 1.17, 0], r: 0.27, az: 0, peel: MUSCLES, label: { at: [-0.05, 1.2, 0.12], side: "left" } },
  { id: "elbow", name: "Upper arm and elbow", topics: ["arm", "upperbone"], packs: ["body"], at: [-0.205, 1.16, -0.03], r: 0.19, az: -12, peel: MUSCLES, label: { at: [0.215, 1.17, 0], side: "right" } },
  { id: "hand", name: "Forearm and hand", topics: ["arm", "upperbone"], packs: ["body"], at: [-0.262, 0.88, 0.02], r: 0.2, az: 0, peel: MUSCLES, label: { at: [-0.25, 0.95, 0.02], side: "left" } },
  { id: "back", name: "Back and spine", topics: ["axial", "trunk"], packs: ["body"], at: [0, 1.2, -0.04], r: 0.31, az: 180, peel: MUSCLES, label: { at: [0.05, 1.12, -0.1], side: "left" } },
  { id: "hip", name: "Hip and thigh", topics: ["hip", "lowerbone"], packs: ["body"], at: [-0.09, 0.75, -0.02], r: 0.26, az: 0, peel: MUSCLES, label: { at: [0.1, 0.72, 0.06], side: "right" } },
  { id: "knee", name: "Knee", topics: ["knee"], packs: ["body"], at: [-0.08, 0.455, -0.02], r: 0.115, az: -15, peel: MUSCLES, label: { at: [-0.088, 0.445, 0.02], side: "left" } },
  { id: "foot", name: "Lower leg and foot", topics: ["ankle", "lowerbone"], packs: ["body"], at: [-0.08, 0.2, 0], r: 0.235, az: -50, peel: MUSCLES, label: { at: [0.09, 0.25, 0], side: "right" } },
  { id: "brain", name: "Brain", topics: ["brain", "cranial"], packs: ["brain"], at: [0, 1.622, -0.012], r: 0.098, az: -90, el: 6, peel: [[1, "Surface"], [2, "Halved"], [3, "Inside"]] },
  { id: "heart", name: "Heart", topics: ["heart", "conduction"], packs: ["heart"], at: [0.022, 1.293, 0.02], r: 0.083, az: 4, peel: [[1, "Outside"], [3, "Valves"]] },
  { id: "lungs", name: "Lungs", topics: ["lung", "airway"], packs: ["lungs"], at: [0.004, 1.315, 0.01], r: 0.17, az: 0, peel: [[1, "Lungs"], [3, "Airways"]] },
  { id: "nerves", name: "Nerves", topics: ["nerve", "spinal"], packs: ["nerves", "brain"], at: [0, 0.86, 0], r: 0.9, az: 180, peel: [] },
  { id: "vessels", name: "Blood vessels", topics: ["vessel"], packs: ["vessels", "heart"], at: [0, 0.86, 0], r: 0.9, az: 0, peel: [] },
];
export const placeById = new Map(PLACES.map((p) => [p.id, p]));

/** The files to load to see some parts in a place. A part isn't always in the place's own: the median nerve isn't in the hand's. */
export const filesFor = (place: Place | null, parts: readonly Structure[], more: readonly Pack[] = []): Pack[] => {
  const files = new Set<Pack>([...(place?.packs ?? []), "body", ...more]);
  for (const p of parts) {
    const has = Object.keys(p.at) as Pack[];
    if (!has.some((k) => files.has(k))) files.add(has[0]!);
  }
  return [...files];
};

/** The best place to look at something from: the smallest one that has it in view. */
export function placeOf(id: string): Place | undefined {
  const mark = landmarkById.get(id);
  const parts = partsOf(id);
  const pack = parts[0] && (Object.keys(parts[0].at) as Pack[])[0];
  if (parts[0] && pack !== "body") {
    // The aorta and the great veins are drawn with the heart, and the windpipe with the lungs.
    const packs = Object.keys(parts[0].at);
    return placeById.get(packs.includes("heart") ? "heart" : packs.includes("lungs") ? "lungs" : packs.includes("brain") && !/accessory|vagus|spinal-cord/.test(id) ? "brain" : packs.includes("vessels") ? "vessels" : "nerves");
  }
  const at = mark?.at ?? jointById.get(id)?.at[0] ?? parts[0]?.at.body;
  if (!at) return undefined;
  const parts0 = PLACES.filter((p) => p.label);
  const gap = (p: Place) => {
    // Pairs are listed by their right side, so the left of the picture is where to look.
    const d = Math.hypot(at[0] - p.at[0], at[1] - p.at[1]) / p.r;
    // The back and the chest share a height. The one it's nearer the surface of wins.
    return d + (p.id === "back" && at[2] > -0.02 ? 1 : 0) + (p.id === "chest" && at[2] < -0.03 ? 1 : 0) + (p.id === "shoulder" && Math.abs(at[0]) < 0.03 ? 0.6 : 0);
  };
  return parts0.reduce((a, b) => (gap(b) < gap(a) ? b : a));
}
