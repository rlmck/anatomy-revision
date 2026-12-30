import { JOINTS } from "./atlas/joints";
import { landmarks, structures } from "./atlas/structures";
import { conditions } from "./conditions";
import { joints, titleOf } from "./jointPages";
import { causes } from "./pain";
import { cardById, cards, topicById, topics } from "./content";
import { glossary } from "./glossary";

export interface Found {
  id: string;
  name: string;
  /** One line about it. */
  about: string;
  kind: "topic" | "card" | "part" | "condition" | "joint" | "diagnose" | "word";
  deck?: string;
}

const KIND: Record<string, string> = { bone: "Bone", muscle: "Muscle", tendon: "Tendon or fascia", cartilage: "Cartilage", ligament: "Ligament", nerve: "Nerve or brain", artery: "Artery", vein: "Vein", lung: "Lung", airway: "Airway", valve: "Heart valve" };
/** Everyday words and abbreviations that aren't in the names themselves. */
const ALSO: Record<string, string> = {
  "msk:deltoid": "shoulder muscle", "msk:trapezius": "traps", "msk:latissimus-dorsi": "lats", "msk:pectoralis-major": "pecs chest", "msk:lunate": "carpal wrist", "msk:pisiform": "carpal wrist", "msk:hamate": "carpal wrist hook", "msk:trapezium": "carpal wrist thumb", "msk:triquetrum": "carpal wrist triquetral", "msk:trapezoid": "carpal wrist", "msk:capitate": "carpal wrist", "msk:flexor-digitorum-superficialis": "fds finger flexor", "msk:flexor-digitorum-profundus": "fdp finger flexor", "neuro:ankle-jerk": "achilles reflex", "msk:clavicle": "collarbone collar bone", "msk:scapula": "shoulder blade", "msk:sternum": "breastbone",
  "msk:frontal-bone": "skull cranium forehead", "msk:parietal-bones": "skull cranium", "msk:temporal-bones": "skull cranium", "msk:occipital-bone": "skull cranium", "msk:sphenoid-bone": "skull cranium", "msk:ethmoid-bone": "skull cranium nose",
  "msk:nasal-bones": "skull face nose", "msk:lacrimal-bones": "skull face", "msk:zygomatic-bones": "skull face cheekbone cheek bone zygoma", "msk:maxilla": "skull face upper jaw", "msk:palatine-bones": "skull face", "msk:inferior-nasal-conchae": "skull face nose turbinate concha", "msk:vomer": "skull face nose septum", "msk:mandible": "skull face lower jaw jawbone", "s:nasal-cartilages": "nose septum",
  "msk:patella": "kneecap", "msk:compact-bone": "cortical", "msk:spongy-bone": "cancellous trabecular", "msk:osteon": "haversian system canal", "msk:osteocyte": "lacuna lacunae canaliculi", "msk:growth-plate": "physis epiphyseal plate", "msk:diaphysis": "shaft", "msk:sesamoid-bone": "kneecap", "msk:tibia": "shin bone", "msk:femur": "thigh bone", "msk:calcaneus": "heel bone", "msk:hamstrings": "back of thigh", "msk:quadriceps": "quads front of thigh", "msk:gluteus-maximus": "glutes buttock", "msk:gastrocnemius": "calf",
  "msk:soleus": "calf", "msk:rectus-abdominis": "abs six pack", "msk:achilles-tendon": "calcaneal tendon heel cord", "msk:acl": "anterior cruciate ligament", "msk:pcl": "posterior cruciate ligament", "msk:mcl": "medial collateral ligament", "msk:lcl": "lateral collateral ligament",
  "msk:atfl": "anterior talofibular ligament", "msk:asis": "anterior superior iliac spine", "msk:hip-bone": "pelvis", "msk:hip-joint": "hip joint", "msk:knee-joint": "knee joint", "msk:tensor-fasciae-latae": "tfl", "msk:iliotibial-band": "itb it band", "cardio:trachea": "windpipe", "cardio:functional-residual-capacity": "frc", "cardio:ventilation-perfusion-matching": "vq v/q mismatch", "cardio:oxyhaemoglobin-dissociation-curve": "oxygen saturation bohr", "cardio:postural-hypotension": "orthostatic low blood pressure fainting", "cardio:first-heart-sound": "s1 lub", "cardio:second-heart-sound": "s2 dub", "cardio:calf-muscle-pump": "venous return skeletal muscle pump", "cardio:atelectasis": "collapsed lung", "cardio:pneumothorax": "collapsed lung", "cardio:cilia": "mucociliary", "msk:sternal-angle": "angle of louis manubriosternal joint", "cardio:larynx": "voice box", "cardio:pharynx": "throat",
  "neuro:central-nervous-system": "cns", "neuro:peripheral-nervous-system": "pns", "neuro:autonomic-nervous-system": "ans", "neuro:cerebrospinal-fluid": "csf", "neuro:upper-motor-neuron": "umn", "neuro:lower-motor-neuron": "lmn", "neuro:vagus-nerve": "cn x 10", "neuro:accessory-nerve": "cn xi 11",
  "neuro:dura-mater": "periosteal meningeal layer", "neuro:subarachnoid-space": "sah", "neuro:epidural-space": "extradural", "neuro:blood-brain-barrier": "blood-brain barrier bbb", "neuro:anterior-cerebral-artery": "aca stroke", "neuro:middle-cerebral-artery": "mca stroke", "neuro:posterior-cerebral-artery": "pca stroke", "neuro:central-sulcus": "gyrus fissure", "neuro:posterior-horn": "dorsal lateral horn", "neuro:anterior-horn": "ventral horn", "neuro:homunculus": "body map",
  "neuro:olfactory-nerve": "cn i 1 smell", "neuro:trochlear-nerve": "cn iv 4", "neuro:abducens-nerve": "cn vi 6", "neuro:glossopharyngeal-nerve": "cn ix 9", "neuro:cell-body": "soma", "neuro:node-of-ranvier": "myelin sheath gap", "neuro:glial-cell": "neuroglia glia", "neuro:axon-terminal": "bouton presynaptic", "neuro:acetylcholine": "ach", "neuro:hyperreflexia": "brisk reflexes", "neuro:babinski-sign": "plantar reflex", "neuro:hypotonia": "low tone floppy flaccid", "neuro:spasticity": "high tone stiff",
  "neuro:facial-nerve": "cn vii 7", "neuro:trigeminal-nerve": "cn v 5", "neuro:optic-nerve": "cn ii 2", "cardio:sinoatrial-node": "sa node pacemaker", "cardio:atrioventricular-node": "av node", "cardio:electrocardiogram": "ecg ekg", "cardio:mitral-valve": "bicuspid",
  "neuro:common-fibular-nerve": "peroneal", "neuro:deep-fibular-nerve": "peroneal", "neuro:superficial-fibular-nerve": "peroneal", "msk:adductor-longus": "groin", "msk:pes-anserinus": "goose foot sgt", "msk:medial-longitudinal-arch": "flat foot feet pes planus", "msk:spring-ligament": "plantar calcaneonavicular ligament", "msk:fibularis-longus": "peroneus longus", "cardio:blood-pressure": "bp", "cardio:oxygen-saturation": "sats spo2", "found:active-range-of-motion": "arom", "found:passive-range-of-motion": "prom",
  "neuro:excitatory-postsynaptic-potential": "excitatory post synaptic", "neuro:inhibitory-postsynaptic-potential": "inhibitory post synaptic", "neuro:gaba": "gamma aminobutyric acid", "neuro:reticular-activating-system": "ras reticular formation", "neuro:lateral-geniculate-nucleus": "lgn thalamus", "neuro:medial-geniculate-nucleus": "mgn thalamus", "neuro:ventral-posterior-nucleus": "vpl vpm thalamus", "neuro:telencephalon": "forebrain prosencephalon", "neuro:mesencephalon": "midbrain", "neuro:metencephalon": "hindbrain rhombencephalon", "msk:fibularis-brevis": "peroneus brevis", "msk:flexor-hallucis-longus": "fhl", "msk:flexor-digitorum-longus": "fdl", "msk:extensor-hallucis-longus": "ehl", "msk:extensor-digitorum-longus": "edl", "msk:flexor-pollicis-brevis": "fpb thenar", "msk:abductor-pollicis-brevis": "apb thenar", "msk:opponens-pollicis": "thenar", "msk:sternocleidomastoid": "scm", "msk:vastus-medialis": "vmo quads", "msk:vastus-lateralis": "quads", "msk:vastus-intermedius": "quads", "msk:bicipital-groove": "intertubercular sulcus", "msk:haversian-canal": "central canal osteonic", "msk:coronary-ligaments": "meniscotibial", "cardio:left-anterior-descending-artery": "lad anterior interventricular", "cardio:right-coronary-artery": "rca", "cardio:circumflex-artery": "lcx cx", "cardio:thyroid-cartilage": "adam's apple", "cardio:tunica-externa": "adventitia", "cardio:vocal-cords": "vocal folds", "cardio:serous-pericardium": "epicardium visceral parietal", "cardio:inspiratory-capacity": "ic", "cardio:end-diastolic-volume": "edv", "cardio:end-systolic-volume": "esv", "cardio:type-i-pneumocytes": "type 1 alveolar cells", "cardio:type-ii-pneumocytes": "type 2 alveolar cells", "cardio:bucket-handle-movement": "ribs", "cardio:interventricular-septum": "ivs",
};

/** Other names in use for nerves, vessels and joints, so a search by either finds them. */
const OTHER: [RegExp, string][] = [
  [/cutaneous nerve of the forearm|vein of the forearm/, "antebrachial"],
  [/cutaneous nerve of the arm/, "brachial"],
  [/cutaneous nerve of the thigh/, "femoral"],
  [/fibular/i, "peroneal"],
  [/^Metacarpophalangeal/, "mcp"],
  [/^Proximal interphalangeal/, "pip"],
  [/^Distal interphalangeal/, "dip"],
  [/^Metatarsophalangeal/, "mtp"],
  [/^Carpometacarpal/, "cmc base of thumb"],
  [/^Temporomandibular/, "tmj jaw"],
  [/^Facet/, "zygapophyseal"],
  [/^Sternocostal/, "sternochondral"],
  [/^Tarsometatarsal/, "lisfranc"],
  [/Profunda brachii/, "deep brachial"],
  [/Profunda femoris/, "deep femoral"],
  [/Coeliac/, "celiac"],
  [/subclavius/, "subclavian"],
  [/\(V1\)/, "cn v1 trigeminal"],
  [/\(V2\)/, "cn v2 trigeminal"],
  [/\(V3\)/, "cn v3 trigeminal"],
];
const other = (name: string) => OTHER.flatMap(([re, word]) => (re.test(name) ? [word] : [])).join(" ");

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // American spellings find the British ones.
    .replace(/hemo/g, "haemo")
    .replace(/\besoph/g, "oesoph")
    .replace(/\bedema/g, "oedema")
    .replace(/fiber/g, "fibre")
    .replace(/\bcenter/g, "centre")
    .replace(/\bgray\b/g, "grey")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

interface Entry {
  found: Found;
  name: string;
  also: string;
  text: string;
  base: number;
}
let index: Entry[] | null = null;

function build(): Entry[] {
  const out: Entry[] = [];
  const add = (found: Found, text: string, base: number) => out.push({ found, name: plain(found.name), also: plain(`${ALSO[found.id] ?? ""} ${found.kind === "part" ? other(found.name) : ""}`), text: plain(text), base });
  for (const t of topics) add({ id: t.id, name: t.name, about: `Guide, ${cards.filter((c) => c.topic === t.id).length} cards`, kind: "topic", deck: t.deck }, t.short, 0.2);
  for (const c of conditions) out.push({ found: { id: c.id, name: c.name, about: "Signs, tests, treatment and rehab", kind: "condition", deck: "msk" }, name: plain(c.name), also: plain(c.also), text: "", base: 0.1 });
  out.push({ found: { id: "", name: "Sore hand or wrist?", about: "Tap where it hurts to see what it might be", kind: "diagnose", deck: "msk" }, name: "sore hand wrist finger thumb", also: "diagnose pain painful hurts hurt injury injured ache", text: "", base: 0 });
  for (const c of causes) out.push({ found: { id: c.id, name: c.name, about: c.sub, kind: "diagnose", deck: "msk" }, name: plain(c.name), also: "", text: "", base: -0.2 });
  for (const j of joints) out.push({ found: { id: j.id, name: `${titleOf(j)} in full`, about: "Bones, capsule, muscles, movement and ligaments", kind: "joint", deck: "msk" }, name: plain(`${j.name} in full`), also: plain(`${titleOf(j)} in full`), text: "", base: -0.5 });
  for (const c of cards) add({ id: c.id, name: c.term, about: c.definition, kind: "card", deck: c.deck }, `${c.definition} ${c.explanation} ${c.aid?.t ?? ""} ${c.aid?.m ?? ""} ${c.action ?? ""} ${c.nerve ?? ""} ${topicById.get(c.topic)!.name}`, 0.3);
  // A word that a card explains is found as that card.
  for (const w of glossary.flatMap((g) => g.words)) if (!w.card) out.push({ found: { id: w.id, name: w.name, about: w.means, kind: "word", deck: w.deck }, name: plain(w.name), also: plain(`${w.plural ?? ""} ${w.or ?? ""} ${w.also}`), text: plain(w.means), base: 0.1 });
  for (const s of [...structures, ...landmarks.map((l) => ({ ...l, kind: "bone" }))]) if (!cardById.has(s.id)) add({ id: s.id, name: s.name, about: `${KIND[s.kind]}${s.kind === "bone" && landmarks.some((l) => l.id === s.id) ? " landmark" : ""}, in the atlas`, kind: "part" }, "", -6.5); // things to learn come before things only drawn
  for (const j of JOINTS) if (!cardById.has(j.id)) add({ id: j.id, name: j.name, about: j.what!, kind: "part" }, "", -6.5);
  return out;
}

/** One letter wrong, missing, extra or swapped still counts, in a word long enough for that not to be another word. */
function near(a: string, b: string): boolean {
  if (a.length < 5) return false;
  const w = b.slice(0, a.length + 1);
  let before: number[] = [];
  let prev = Array.from({ length: w.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= w.length; j++) {
      const swapped = i > 1 && j > 1 && a[i - 1] === w[j - 2] && a[i - 2] === w[j - 1] ? before[j - 2]! + 1 : Infinity;
      row.push(Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === w[j - 1] ? 0 : 1), swapped));
    }
    [before, prev] = [prev, row];
  }
  return Math.min(...prev.slice(-3)) <= (a.length > 8 ? 2 : 1);
}

/** How well one typed word fits, from 0 to 10. */
function fit(word: string, e: Entry): number {
  const names = e.name.split(" ");
  const at = names.findIndex((n) => n.startsWith(word));
  if (at >= 0) return (names[at] === word ? 10 : 8) - Math.min(2, at * 0.5);
  if (e.also.split(" ").some((n) => n.startsWith(word))) return 7;
  if (word.length > 2 && e.name.includes(word)) return 5;
  if (names.some((n) => near(word, n))) return 4;
  // "C5" says as much as a long word does.
  return (word.length > 2 || /\d/.test(word)) && ` ${e.text}`.includes(` ${word}`) ? 2 : 0;
}

const SMALL = new Set(["a", "and", "in", "of", "the", "to"]);

export function find(query: string, limit = 24, only: (f: Found) => boolean = () => true): Found[] {
  index ??= build();
  const q = plain(query);
  if (!q) return [];
  const all = q.split(" ");
  const some = all.filter((w) => !SMALL.has(w));
  const words = some.length ? some : all;
  return index
    .flatMap((e) => {
      if (!only(e.found)) return [];
      const fits = words.map((w) => fit(w, e));
      if (fits.some((f) => f === 0)) return [];
      const whole = e.name === q ? 12 : e.name.startsWith(q) ? 6 : ` ${e.also} `.includes(` ${q} `) ? 5 : 0;
      return [{ e, score: fits.reduce((a, b) => a + b, 0) / fits.length + whole + e.base - e.name.length * 0.02 }];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.e.found);
}
