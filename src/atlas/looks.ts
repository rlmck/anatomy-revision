import { isNerve, type Place, shownBy, type Sorts, withBranches } from "./anatomy";
import angles from "./angles.json";
import { type Pack, SKULL, type Structure, structureById } from "./structures";
import type { Look, Role } from "./viewer";

/**
 * place: picked out among its neighbours. alone: on the bare bones. attach: a glass muscle, with where it starts and
 * ends filled in. move: the bones moving, with the muscle drawn as strands. nerve: with its nerve.
 */
export type Mode = "place" | "alone" | "attach" | "move" | "nerve";

/** Where each structure is best seen from, and what has to turn to glass for it to be seen at all. Measured by tools/atlas/angles.mjs. */
const CHEST_WALL = ["msk:true-ribs", "msk:false-ribs", "msk:floating-ribs", "msk:sternum", "s:costal-cartilages", "cardio:internal-intercostals", "cardio:innermost-intercostals", "cardio:transversus-thoracis", "msk:transversus-abdominis"];
const SPINE = ["msk:atlas", "msk:axis", "msk:cervical-vertebrae", "msk:thoracic-vertebrae", "msk:lumbar-vertebrae", "msk:sacrum", "msk:intervertebral-disc", "s:coccyx", "s:ligamenta-flava", "s:supraspinous-ligament", "s:interspinous-ligaments"];
const CORTEX = ["neuro:frontal-lobe", "neuro:parietal-lobe", "neuro:temporal-lobe", "neuro:occipital-lobe", "neuro:primary-motor-cortex", "neuro:primary-somatosensory-cortex", "s:insula", "s:limbic-lobe"];
const DEEP = ["neuro:basal-ganglia", "neuro:thalamus", "s:hippocampus", "s:amygdala", "neuro:corpus-callosum", "neuro:brain-ventricles", "neuro:optic-nerve", "neuro:olfactory-nerve", "neuro:oculomotor-nerve", "neuro:trochlear-nerve", "neuro:trigeminal-nerve", "neuro:abducens-nerve", "neuro:facial-nerve", "neuro:vestibulocochlear-nerve", "s:ophthalmic-nerve", "s:maxillary-nerve"];
export const ANGLES: Record<string, { az: number; el?: number; clear?: string[] }> = {
  ...(angles as unknown as Record<string, { az: number; clear?: string[] }>),
  // Better chosen by eye: deep parts that are always partly covered.
  "msk:rectus-abdominis": { az: 0, clear: ["msk:external-oblique", "msk:internal-oblique", "msk:transversus-abdominis"] },
  "msk:plantar-fascia": { az: 180 },
  // From the palm, where its hook is.
  "msk:hamate": { az: 12, clear: ["msk:pisiform"] },
  // From the palm, with the tendons and lumbricals in front of them turned to glass.
  "msk:palmar-interossei": { az: 0, clear: ["msk:lumbricals", "msk:flexor-digitorum-profundus", "msk:flexor-digitorum-superficialis", "s:adductor-pollicis", "s:flexor-pollicis-longus", "s:palmar-aponeurosis", "s:flexor-digiti-minimi-hand", "s:opponens-digiti-minimi-hand", "s:abductor-digiti-minimi-hand"] },
  "neuro:median-nerve": { az: -8 },
  "neuro:femoral-nerve": { az: -10 },
  "neuro:obturator-nerve": { az: 0 },
  "cardio:pulmonary-vein": { az: 180 },
  "cardio:diaphragm": { az: -25, clear: CHEST_WALL },
  "cardio:bronchi": { az: 0, clear: ["s:right-upper-lobe", "s:right-middle-lobe", "s:right-lower-lobe", "s:left-upper-lobe", "s:left-lower-lobe"] },
  ...Object.fromEntries(["neuro:frontal-lobe", "neuro:parietal-lobe", "neuro:temporal-lobe", "neuro:occipital-lobe", "neuro:cerebellum", "neuro:medulla-oblongata"].map((id) => [id, { az: -90 }])),
  ...Object.fromEntries(["neuro:optic-nerve", "neuro:oculomotor-nerve", "neuro:trigeminal-nerve", "neuro:facial-nerve", "neuro:vestibulocochlear-nerve", "neuro:hypoglossal-nerve", "neuro:olfactory-nerve", "neuro:trochlear-nerve", "neuro:abducens-nerve", "neuro:glossopharyngeal-nerve", "s:ophthalmic-nerve", "s:maxillary-nerve"].map((id) => [id, { az: -60, clear: CORTEX }])),
  "msk:parietal-bones": { az: -90 },
  // Deep inside the skull, so the rest of it turns to glass.
  ...Object.fromEntries(([["msk:sphenoid-bone", -30], ["msk:ethmoid-bone", -45], ["msk:palatine-bones", -45], ["msk:vomer", -60], ["msk:inferior-nasal-conchae", -45]] as const).map(([id, az]) => [id, { az, clear: [...SKULL, "s:nasal-cartilages"] }])),
  "cardio:pharynx": { az: -125, clear: [...SKULL, ...SPINE, "msk:mandible"] },
  "neuro:medulla-oblongata": { az: -35, clear: [...CORTEX, ...DEEP, "neuro:cerebellum", "s:pituitary"] },
  "s:pituitary": { az: -60, clear: [...CORTEX, ...DEEP] },
  // From above, with what sits on them turned to glass.
  "msk:medial-meniscus": { az: 25, el: 50, clear: ["msk:femur", "msk:patella"] },
  "msk:lateral-meniscus": { az: -25, el: 50, clear: ["msk:femur", "msk:patella"] },
  "msk:atlas": { az: 150, el: 40, clear: [...SKULL, "s:nasal-cartilages"] },
  "msk:axis": { az: 150, el: 30, clear: [...SKULL, "s:nasal-cartilages", "msk:atlas"] },
  // These run on the inside of the jaw.
  ...Object.fromEntries(["s:mandibular-nerve", "s:buccal-nerve", "s:lingual-nerve", "s:inferior-alveolar-nerve", "s:mental-nerve", "s:nerve-to-mylohyoid"].map((id) => [id, { az: -60, clear: SKULL }])),
  "neuro:spinal-cord": { az: 180, clear: SPINE },
  "neuro:cauda-equina": { az: 180, clear: SPINE },
  "s:spinal-roots-dorsal": { az: 180, clear: SPINE },
  "s:spinal-roots-ventral": { az: 0, clear: [...SPINE, ...CHEST_WALL] },
  "cardio:epiglottis": { az: -60, clear: ["cardio:larynx", "cardio:pharynx"] },
  // Deep in the middle, so everything round them turns to glass.
  "neuro:midbrain": { az: -90, clear: [...CORTEX, ...DEEP, "neuro:cerebellum"] },
  "neuro:pons": { az: -90, clear: [...CORTEX, ...DEEP, "neuro:cerebellum"] },
  "neuro:hypothalamus": { az: -90, clear: [...CORTEX, ...DEEP, "neuro:cerebellum"] },
  "neuro:thalamus": { az: -90, clear: [...CORTEX, "neuro:basal-ganglia", "neuro:brain-ventricles"] },
};

/** Bones that hide an end of a muscle, and turn to glass to show it. */
const ENDS_BEHIND: Record<string, readonly string[]> = { "msk:biceps-brachii": ["msk:humerus"] };
/** Where to look from when one end would be right behind another. */
export const ENDS_AZ: Record<string, number> = { "msk:biceps-brachii": -28 };

export interface Show {
  place: Place | null;
  layer: number;
  /** The sorts of thing picked out. With none, everything is in full colour. */
  on: Sorts;
  parts: readonly Structure[];
  mode: Mode;
  nerveIds: readonly string[];
  /** What to turn to glass, if not the usual things in the way. */
  clear?: readonly string[];
  /** Muscles with no strands to draw, which stay whole while the bones move. */
  whole?: readonly string[];
  /** One named part is picked out, so everything round it turns to glass. */
  focus?: boolean;
}

export const NONE: Sorts = new Set();
const HIDDEN: Look = { solid: 0 };
const PLAIN: Look = { solid: 1 };
const isMuscle = (s: Structure) => s.kind === "muscle" || s.kind === "tendon";
const CAPSULE = /capsule/;
const THORAX = /ribs|sternum|costal|thoracic-vert/;

/** The bones of the forearm and hand, by where they are: the hip and thigh are behind them from the side. */
const FOREARM = (s: Structure) => !!s.at.body && s.at.body[0] < -0.18 && s.at.body[1] < 1.15 && s.at.body[1] > 0.6;
/** Only the bones, and any muscles that bend along with them. */
export const skeleton =
  ({ whole = [], hand = [], alone }: { whole?: readonly string[]; hand?: readonly string[]; alone?: boolean }) =>
  (s: Structure, role: Role, pack: Pack): Look =>
    pack === "hand" ? (hand.some((id) => s.id.startsWith(id)) ? PLAIN : HIDDEN) : alone && !FOREARM(s) ? HIDDEN : !role && pack === "body" && (s.kind === "bone" || (s.kind === "cartilage" && !/articular-disc/.test(s.id)) || /intervertebral-disc|interpubic|menisc/.test(s.id) || whole.includes(s.id)) ? PLAIN : HIDDEN;

export function look(show: Show): (s: Structure, role: Role, pack: Pack) => Look {
  const { place, layer, on, parts, mode } = show;
  const [nerves, vessels, joints] = [on.has("nerves"), on.has("vessels"), on.has("joints")];
  const organ = place && !place.packs.includes("body") ? place : null;
  const picked = new Set(parts.map((p) => p.id));
  const nerve = new Set(mode === "nerve" ? show.nerveIds.flatMap((id) => withBranches(structureById.get(id)!).map((s) => s.id)) : []);
  if (!parts.length) return (s, role, pack) => plain(s, role, pack);

  const top = Math.min(...parts.map((p) => p.layer));
  /** A tunnel: a band drawn as glass, so the nerve under it can be seen. */
  const tunnel = parts.some(isMuscle) && parts.some((p) => p.kind === "nerve");
  const muscles = parts.some(isMuscle) && !tunnel;
  const clear = new Set((show.clear ?? parts.flatMap((p) => ANGLES[p.id]?.clear ?? [])).filter((id) => !picked.has(id)));
  if (mode === "attach") for (const p of parts) for (const id of ENDS_BEHIND[p.id] ?? []) clear.add(id);
  const bodyPart = parts.some((p) => p.at.body);
  /** Seen from underneath, so the rest of the body would loom behind it. */
  const sole = picked.has("msk:plantar-fascia");

  const bones = skeleton({ whole: show.whole });
  const moving = (s: Structure, role: Role, pack: Pack): Look => (bones(s, role, pack) === HIDDEN ? HIDDEN : clear.has(s.id) && THORAX.test(s.id) ? { solid: 0, ghost: 0.55 } : PLAIN);

  return (s, role, pack) => {
    const own = picked.has(s.id);
    // Bones only, and the muscles that bend with the trunk. A ligament belongs to two bones, so it would be left behind by one.
    if (mode === "move" && !(role && own)) return moving(s, role, pack);
    if (role) return own && (mode === "alone" || mode === "attach" || mode === "move") ? PLAIN : HIDDEN;
    if (nerve.has(s.id)) return { solid: 1, glow: 0.5 };
    if (own) {
      if (tunnel && isMuscle(s)) return { solid: 0, ghost: 1 };
      if (mode === "attach") return { solid: 0, ghost: 1 };
      if (mode === "nerve") return { solid: 0, ghost: 0.85 };
      return { solid: 1, glow: mode === "place" ? 0.3 : 0 };
    }
    // A nerve or vessel picked in a region, among the others that were already on.
    if (place && !organ && !bodyPart) {
      if (pack === "body") return s.kind === "bone" || s.kind === "cartilage" ? { solid: 1, faint: 0.5 } : HIDDEN;
      return lines(s, pack) ? { solid: 1, faint: 0.62 } : HIDDEN;
    }
    if (organ || !bodyPart) {
      if (pack === "body") return s.kind === "bone" || s.kind === "cartilage" ? (organ && !["nerves", "vessels"].includes(organ.id) ? HIDDEN : clear.has(s.id) ? { solid: 0, ghost: 0.5 } : { solid: 1, faint: 0.72 }) : HIDDEN;
      if (organ && !organ.packs.includes(pack)) return HIDDEN;
      if (clear.has(s.id) || s.layer < top) return { solid: 0, ghost: 0.5 };
      return mode === "alone" ? { solid: 0, ghost: 0.3 } : { solid: 1, faint: 0.8 };
    }
    if (pack !== "body" || (sole && s.at.body![1] > 0.3)) return HIDDEN;
    if (clear.has(s.id)) return { solid: 0, ghost: s.kind === "bone" ? 0.55 : 0.3 };
    if (show.focus && !muscles) return s.kind === "ligament" || isMuscle(s) ? HIDDEN : { solid: 0, ghost: 0.22 };
    if (isMuscle(s)) return muscles && mode === "place" && s.layer >= top ? { solid: 1, faint: 0.84 } : HIDDEN;
    if (s.kind === "ligament") return muscles ? (CAPSULE.test(s.id) ? HIDDEN : { solid: 1, faint: 0.4 }) : HIDDEN;
    if (s.kind === "airway") return { solid: 1, faint: 0.6 };
    return { solid: 1, faint: muscles ? (mode === "place" ? 0.35 : 0.12) : 0.7 };
  };

  /** The nerves of the head are in the same file as the brain. */
  function lines(s: Structure, pack: Pack) {
    return (nerves && (pack === "nerves" || (pack === "brain" && isNerve(s) && !s.at.nerves))) || (vessels && pack === "vessels");
  }

  function plain(s: Structure, role: Role, pack: Pack): Look {
    if (role) return HIDDEN;
    if (organ) {
      if (pack === "body") {
        if (organ.id === "nerves" || organ.id === "vessels") return s.kind === "bone" || s.kind === "cartilage" ? { solid: 1, faint: 0.66 } : HIDDEN;
        return THORAX.test(s.id) && organ.id === "lungs" ? { solid: 0, ghost: 0.28 } : HIDDEN;
      }
      if (!organ.packs.includes(pack)) return HIDDEN;
      return layer >= 3 && s.layer < 3 && !(organ.id === "lungs" && s.kind === "airway") && !(organ.id === "brain" && /cerebellum|midbrain|pons|medulla|spinal/.test(s.id)) ? { solid: 0, ghost: 0.42 } : PLAIN;
    }
    if (pack !== "body") return lines(s, pack) ? PLAIN : HIDDEN;
    if (!isMuscle(s)) {
      if (CAPSULE.test(s.id) && (layer < 4 || on.size)) return HIDDEN;
      // The front of the nose is cartilage. With the bones picked out it's taken off, to show the opening behind it.
      if (s.id === "s:nasal-cartilages" && on.has("bones")) return HIDDEN;
      if (!on.size || shownBy(s, on)) return PLAIN;
      // Ligaments would cover the joints they hold together. Everything else fades back.
      if (s.kind === "ligament" && (joints || on.has("bones"))) return HIDDEN;
      return { solid: 1, faint: 0.55 };
    }
    if (s.layer < layer) return HIDDEN;
    return !on.size || shownBy(s, on) ? PLAIN : { solid: 0, ghost: joints || on.has("bones") ? 0.3 : 0.5 };
  }
}
