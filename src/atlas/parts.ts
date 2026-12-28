import { GROUPS } from "./anatomy";
import pieces from "./pieces.json";
import { landmarkById, type Pack, structureById } from "./structures";
import vertebrae from "./vertebrae.json";
import type { Paint, Shape, View } from "./viewer";

/** A named part of a structure, coloured in and labelled when the structure is opened. */
export interface Part {
  name: string;
  /** What the 3D model calls the pieces it's made of. */
  pieces?: RegExp;
  /** Or another structure, all of it. */
  of?: string;
  /** Or the stretch of one bone it takes up. */
  shapes?: readonly S[];
  /** Or a point on the bone, which gets a word but no colour, and the way it faces. A hole has nothing to point at but its middle. */
  mark?: { at: P; n: P; hole?: boolean };
  /** The structure or landmark with a page of its own. */
  opens?: string;
  /** The number of its colour, if not the next one. */
  colour?: number;
  /** Its own parts, one step deeper, and where to look at them from. */
  inside?: { parts: readonly Part[]; view: View };
}

type P = readonly [number, number, number];
type S = Omit<Shape, "part">;
const metres = (p: P): P => [p[0] / 1000, p[1] / 1000, p[2] / 1000];
/** All of these are in millimetres. A small feature: everything within r of a point. */
const ball = (a: P, r: number, facing?: P): S => ({ a: metres(a), r: r / 1000, over: true, ...(facing && { facing }) });
/** Everything within r of a line through these points. */
const rod = (r: number, ...at: P[]): S[] => at.slice(1).map((b, i) => ({ a: metres(at[i]!), b: metres(b), r: r / 1000, over: true }));
/** A wide area, which gives way to any small feature on it. Two that touch meet halfway between them, or nearer the smaller. */
const area = (a: P, r: number, facing?: P): S => ({ a: metres(a), r: r / 1000, ...(facing && { facing }) });
const long = (r: number, ...at: P[]): S[] => rod(r, ...at).map((s) => ({ ...s, over: false }));

const zone = (name: string, ...shapes: (S | S[])[]): Part => ({ name, shapes: shapes.flat() });
/** One with a page of its own. */
const page = (opens: string, name: string, ...shapes: (S | S[])[]): Part => ({ ...zone(name, ...shapes), opens });
/** A point that's in the model already, with a page of its own. */
const point = (opens: string, name: string): Part => {
  const { at, n } = landmarkById.get(opens)!;
  return { name, opens, mark: { at, n } };
};
const spot = (name: string, at: P, n: P, hole = false): Part => ({ name, mark: { at: metres(at), n, ...(hole && { hole }) } });

const made = (...list: [name: string, pieces: RegExp][]): Part[] => list.map(([name, re]) => ({ name, pieces: re }));
const ORDINAL = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"];
const NTH = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
/** Bones that come in a row, such as ribs. */
const row = (from: number, to: number, what: string, re: (word: string, n: number) => RegExp): Part[] => Array.from({ length: to - from + 1 }, (_, i) => ({ name: `${NTH[from + i - 1]} ${what}`, pieces: re(ORDINAL[from + i - 1]!, from + i) }));

/** The parts every vertebra from C3 down has. They were measured on the model, so only the odd ones needed moving by eye. */
function vertebra(name: string): Part["inside"] {
  const v = vertebrae[name as keyof typeof vertebrae] as unknown as Record<"body" | "arch" | "pedicle" | "superior" | "inferior", P> & { spine: [P, P]; transverse: [P, P]; h: number };
  const k = name[0] === "C" ? 0.75 : name[0] === "T" ? 0.9 : 1.15;
  const [a, b] = [v.body, v.spine[1]].map(metres) as [P, P];
  return {
    parts: [
      zone("Body", area(v.body, 60)),
      zone("Pedicles", ball(v.pedicle, 7 * k)),
      zone("Transverse processes", rod(name === "T12" ? 7.5 : name === "T1" ? 8 : name[0] === "T" ? 11.5 : 8.5 * k, ...v.transverse)),
      zone("Superior articular processes", ball(v.superior, 8.5 * k)),
      zone("Inferior articular processes", ball(v.inferior, 9 * k)),
      zone("Laminae", area(v.arch, 60)),
      zone("Spinous process", rod(v.h, ...v.spine), ball(v.spine[1], v.h * 1.7)),
    ],
    view: { at: [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: 0.044 * k + 0.009, az: 145, el: 30 },
  };
}
const spine = (letter: string, from: number, to: number): Part[] => Array.from({ length: to - from + 1 }, (_, i) => ({ name: `${letter}${from + i}`, pieces: new RegExp(`^Vertebra ${letter}${from + i}$`), inside: vertebra(`${letter}${from + i}`) }));

/** Structures the model draws in pieces that have names of their own. */
const DRAWN: Record<string, readonly Part[]> = {
  /* bones */
  "msk:sternum": made(["Manubrium", /^Manubrium/], ["Body", /^Body/], ["Xiphoid process", /^Xiphoid/]),
  "msk:true-ribs": row(1, 7, "rib", (w) => new RegExp(`^${w} rib`)),
  "msk:false-ribs": row(8, 10, "rib", (w) => new RegExp(`^${w} rib`)),
  "msk:floating-ribs": row(11, 12, "rib", (w) => new RegExp(`^${w} rib`)),
  "msk:cervical-vertebrae": [{ name: "C1 (atlas)", of: "msk:atlas", opens: "msk:atlas" }, { name: "C2 (axis)", of: "msk:axis", opens: "msk:axis" }, ...spine("C", 3, 7)],
  "msk:thoracic-vertebrae": spine("T", 1, 12),
  "msk:lumbar-vertebrae": spine("L", 1, 5),
  "msk:metacarpals": row(1, 5, "metacarpal", (w) => new RegExp(`^${w} meta`)),
  "msk:metatarsals": row(1, 5, "metatarsal", (w) => new RegExp(`^${w} meta`)),
  "s:phalanges-hand": made(["Proximal phalanges", /^Prox/], ["Middle phalanges", /^Mid/], ["Distal phalanges", /^Dist/]),
  "s:phalanges-foot": made(["Proximal phalanges", /^Prox/], ["Middle phalanges", /^Mid/], ["Distal phalanges", /^Dist/]),
  "s:cuneiforms": made(["Medial cuneiform", /^Medial/], ["Intermediate cuneiform", /^Inter/], ["Lateral cuneiform", /^Lateral/]),
  /* ligaments */
  "msk:mcl": made(["Superficial part", /^Superficial/], ["Deep part", /^Deep/]),
  "s:deltoid-ligament": made(["Tibionavicular part", /^Tibionav/], ["Tibiocalcaneal part", /^Tibiocalc/], ["Posterior tibiotalar part", /^Posterior/]),
  "s:coracoclavicular-ligament": made(["Conoid ligament", /^Conoid/], ["Trapezoid ligament", /^Trapezoid/]),
  "s:glenohumeral-ligaments": made(["Superior glenohumeral ligament", /^Superior/], ["Middle glenohumeral ligament", /^Middle/], ["Inferior glenohumeral ligament", /^Inferior/]),
  "s:iliofemoral-ligament": made(["Transverse part", /^Transverse/], ["Descending part", /^Descending/]),
  /* muscles */
  "msk:deltoid": made(["Clavicular part", /^Clav/], ["Acromial part", /^Acromial/], ["Spinal part", /^Scapular/]),
  // The model has the names of these two the wrong way round: its "descending part" is the lower one.
  "msk:trapezius": made(["Upper part", /^Asc/], ["Middle part", /^Trans/], ["Lower part", /^Desc/]),
  "msk:rhomboids": made(["Rhomboid minor", /minor/], ["Rhomboid major", /major/]),
  "msk:pectoralis-major": made(["Clavicular head", /^Clav/], ["Sternocostal head", /^Stern/], ["Abdominal part", /Abdominal/]),
  "msk:biceps-brachii": made(["Long head", /^Long/], ["Short head", /^Short/]),
  "msk:triceps-brachii": made(["Long head", /^Long/], ["Lateral head", /^Lat/], ["Medial head", /^Med/]),
  "msk:pronator-teres": made(["Humeral head", /^Super/], ["Ulnar head", /^Deep/]),
  "s:flexor-carpi-ulnaris": made(["Humeral head", /^Hum/], ["Ulnar head", /^Uln/]),
  "s:extensor-carpi-ulnaris": made(["Humeral head", /^Hum/], ["Ulnar head", /^Uln/]),
  "msk:flexor-digitorum-superficialis": made(["Humero-ulnar head", /^Hum/], ["Radial head", /^Rad/]),
  // The model calls these two pieces "deep head" and "opponens pollicis" the wrong way round, which tools/atlas/parts.mjs puts right.
  "s:flexor-pollicis-brevis": made(["Superficial head", /^Super/], ["Deep head", /^Opponens/]),
  "s:adductor-pollicis": made(["Oblique head", /^Obl/], ["Transverse head", /^Trans/]),
  "msk:biceps-femoris": made(["Long head", /^Long/], ["Short head", /^Short/]),
  "msk:gastrocnemius": made(["Medial head", /^Med/], ["Lateral head", /^Lat/]),
  "s:flexor-hallucis-brevis": made(["Medial head", /^Med/], ["Lateral head", /^Lat/]),
  "s:adductor-hallucis": made(["Oblique head", /^Obl/], ["Transverse head", /^Trans/]),
  "s:iliocostalis": made(["Iliocostalis thoracis", /thoracis/], ["Iliocostalis lumborum", /lumborum/]),
  "s:longissimus": made(["Longissimus capitis", /capitis/], ["Longissimus cervicis", /colli/], ["Longissimus thoracis", /thoracis/]),
  "s:spinalis": made(["Spinalis cervicis", /colli/], ["Spinalis thoracis", /thoracis/]),
  "msk:multifidus": made(["Multifidus cervicis", /colli/], ["Multifidus thoracis", /thoracis/], ["Multifidus lumborum", /lumborum/]),
  // Nor is its "spinalis capitis" that: it's the size and place of semispinalis capitis.
  "s:semispinalis": made(["Semispinalis capitis", /capitis/], ["Semispinalis cervicis", /colli/], ["Semispinalis thoracis", /thoracis/]),
  "s:splenius": made(["Splenius capitis", /capitis/], ["Splenius cervicis", /colli/]),
  "msk:pelvic-floor": made(["Pubococcygeus", /^Pubococc/], ["Iliococcygeus", /^Ilio/]).concat({ name: "Coccygeus", pieces: /^Cocc/, colour: 4 }),
  "s:masseter": made(["Superficial part", /^Super/], ["Deep part", /^Deep/]),
  "s:orbicularis-oculi": made(["Orbital part", /^Orb/], ["Palpebral part", /^Palp/]),
  "s:digastric": made(["Anterior belly", /^Ant/], ["Intermediate tendon", /^Inter/], ["Posterior belly", /^Post/]),
  "s:pterygoids": made(["Lateral pterygoid", /lateral/], ["Medial pterygoid", /^Medial/]),
  "s:scalenes": made(["Anterior scalene", /anterior/], ["Middle scalene", /medius/], ["Posterior scalene", /posterior/]),
  /* heart, vessels and lungs */
  "cardio:aorta": made(["Ascending aorta", /^Asc/], ["Arch of the aorta", /arch/], ["Descending thoracic aorta", /^Thoracic/], ["Abdominal aorta", /^Abd/]),
  "s:arch-branches": made(["Brachiocephalic trunk", /^Brach/], ["Left common carotid artery", /carotid/], ["Left subclavian artery", /subclavian/]),
  "cardio:pulmonary-artery": made(["Pulmonary trunk", /trunk/], ["Right pulmonary artery", /^Right/], ["Left pulmonary artery", /^Left/]),
  "cardio:pulmonary-vein": made(["Left superior", /^Left sup/], ["Left inferior", /^Left inf/], ["Right superior", /^Right sup/], ["Right inferior", /^Right inf/]),
  "cardio:coronary-arteries": made(["Right coronary artery", /^Right/], ["Left coronary artery", /^Left/], ["Left anterior descending artery", /nterior inter/], ["Circumflex artery", /^Circ/]),
  "s:cardiac-veins": made(["Coronary sinus", /sinus/], ["Great cardiac vein", /^Great/], ["Middle cardiac vein", /^Middle/], ["Inferior veins of the left ventricle", /^Inferior/]),
  "cardio:aortic-valve": made(["Right coronary cusp", /^Right/], ["Left coronary cusp", /^Left/], ["Non-coronary cusp", /^Non/]),
  "cardio:pulmonary-valve": made(["Anterior cusp", /^Ant/], ["Right cusp", /^Right/], ["Left cusp", /^Left/]),
  "cardio:larynx": made(["Thyroid cartilage", /^Thyroid/], ["Cricoid cartilage", /^Cric/], ["Arytenoid cartilages", /^Aryt/]),
  // The model's oropharynx runs on into the mouth, so only the back of it is coloured.
  "cardio:pharynx": [...made(["Nasopharynx", /^Naso/]), { name: "Oropharynx", pieces: /^Oro/, shapes: rod(24, [0, 1505, 12], [0, 1555, 12]) }, ...made(["Laryngopharynx", /^Laryngo/])],
  "cardio:bronchi": made(["Right main bronchus", /^Right main/], ["Left main bronchus", /^Left main/], ["Intermediate bronchus", /^Intermediate/], ["Lobar bronchi", /lobar/], ["Segmental bronchi", /segmental/]),
  /* brain */
  "neuro:frontal-lobe": [
    ...made(["Superior frontal gyrus", /^Superior frontal gyrus/], ["Middle frontal gyrus", /^Middle/], ["Inferior frontal gyrus", /inferior frontal gyrus/], ["Orbital gyri", /^Orbital gyri/]),
    { name: "Primary motor cortex", of: "neuro:primary-motor-cortex", opens: "neuro:primary-motor-cortex" },
  ],
  "neuro:parietal-lobe": [
    { name: "Primary somatosensory cortex", of: "neuro:primary-somatosensory-cortex", opens: "neuro:primary-somatosensory-cortex" },
    ...made(["Superior parietal lobule", /^Superior/], ["Supramarginal gyrus", /^Supra/], ["Angular gyrus", /^Ang/], ["Precuneus", /^Prec/]),
  ],
  "neuro:temporal-lobe": made(["Superior temporal gyrus", /^Superior temporal gyrus/], ["Middle temporal gyrus", /^Middle/], ["Inferior temporal gyrus", /^Inferior temporal gyrus/], ["Temporal pole", /pole/], ["Parahippocampal gyrus", /^Medial/]),
  "neuro:occipital-lobe": made(["Cuneus", /^Cuneus/], ["Lingual gyrus", /^Ling/], ["Calcarine sulcus", /^Calc/], ["Occipital pole", /pole/], ["Lateral occipital gyri", /^Lateral|^Superior occ|^Inferior occ/]),
  "neuro:cerebellum": made(["Vermis", /^(Central lobule|Culmen|Declive|Folium|Lingula|Nodule|Pyramis|Tuber|Uvula)/], ["Hemispheres", /quadrangular|Biventral|Gracile|semilunar|^Wing/], ["Tonsils", /^Tonsil/], ["Flocculus", /^Flocc/]),
  "neuro:midbrain": made(["Superior colliculi", /^Superior/], ["Inferior colliculi", /^Inferior/]),
  // The model's own are just under the surface, so they're painted on it.
  "neuro:medulla-oblongata": [zone("Pyramids", rod(4.2, [-3, 1577, -4], [-3, 1562, -12])), zone("Olives", rod(3.8, [-10, 1575, -10], [-10, 1565, -16]))],
  "neuro:hypothalamus": made(["Mammillary bodies", /^Mam/]),
  "neuro:basal-ganglia": made(["Caudate nucleus", /^Caud/], ["Putamen", /^Put/], ["Globus pallidus", /^Glob/]),
  "neuro:brain-ventricles": made(["Lateral ventricles", /^Lateral/], ["Third ventricle", /^Third/], ["Cerebral aqueduct", /^Aq/], ["Fourth ventricle", /^Fourth/]),
  "neuro:optic-nerve": made(["Optic nerve", /nerve/], ["Optic chiasm", /chiasm/], ["Optic tract", /tract/]),
  "s:hippocampus": made(["Hippocampus", /^Hipp/], ["Fornix", /^Forn/]),
  "s:pituitary": made(["Anterior pituitary", /^Aden/], ["Posterior pituitary", /^Neuro/]),
};

/** Bones the model draws in one piece. Each part is marked out by eye against a labelled plate, in metres on the right side. */
const REGIONS: Record<string, readonly Part[]> = {
  /* arm */
  "msk:clavicle": [zone("Sternal end", rod(16, [-15, 1402, 38], [-22, 1404, 40])), zone("Shaft", long(40, [-30, 1405, 38], [-70, 1408, 25], [-100, 1414, -15], [-125, 1417, -36])), zone("Acromial end", ball([-143, 1418, -37], 19))],
  "msk:scapula": [
    page("msk:acromion", "Acromion", rod(16, [-163, 1412, -34], [-159, 1409, -50], [-152, 1407, -58])),
    page("s:spine-of-scapula", "Spine of the scapula", rod(9, [-66, 1371, -100], [-100, 1379, -98], [-113, 1388, -91], [-146, 1401, -66])),
    page("msk:coracoid-process", "Coracoid process", rod(14, [-125, 1401, -32], [-138, 1394, -5])),
    page("msk:glenoid-fossa", "Glenoid fossa", ball([-150, 1386, -37], 16, [-0.93, 0, 0.36]), ball([-151, 1369, -36], 15, [-0.93, 0, 0.36])),
    page("s:supraspinous-fossa", "Supraspinous fossa", area([-92, 1396, -84], 40, [0, 0.3, -0.95])),
    page("s:infraspinous-fossa", "Infraspinous fossa", { ...area([-75, 1358, -102], 40, [0, 0, -1]), b: metres([-112, 1368, -92]) }, area([-95, 1335, -98], 55, [0, 0, -1]), area([-98, 1290, -102], 40, [0, 0, -1])),
    page("s:subscapular-fossa", "Subscapular fossa", area([-95, 1375, -66], 50, [0, 0, 1]), area([-95, 1310, -92], 55, [0, 0, 1])),
    page("s:superior-angle", "Superior angle", ball([-82, 1407, -76], 9)),
    page("s:inferior-angle", "Inferior angle", ball([-94, 1260, -101], 13)),
    page("s:medial-border-scapula", "Medial border", rod(4.5, [-66, 1391, -90], [-61, 1372, -101], [-61, 1335, -107], [-70, 1300, -111], [-82, 1274, -110])),
    zone("Lateral border", rod(5, [-143, 1356, -46], [-124, 1318, -76], [-107, 1274, -94])),
  ],
  "msk:humerus": [
    page("s:head-of-humerus", "Head", ball([-158, 1386, -29], 23.5)),
    page("msk:greater-tubercle", "Greater tubercle", ball([-190, 1394, -28], 16)),
    page("s:lesser-tubercle", "Lesser tubercle", ball([-170, 1383, -4], 8.5)),
    page("s:intertubercular-groove", "Intertubercular groove", rod(3.5, [-181, 1394, -11], [-182, 1383, -10], [-182, 1364, -12])),
    page("s:surgical-neck", "Surgical neck", ball([-180, 1355, -27], 19)),
    page("s:deltoid-tuberosity", "Deltoid tuberosity", rod(8, [-206, 1303, -30], [-210, 1270, -33])),
    page("s:radial-groove", "Radial groove", rod(5.5, [-191, 1300, -41], [-203, 1268, -44], [-213, 1238, -40])),
    zone("Shaft", long(26, [-181, 1345, -27], [-200, 1270, -31], [-207, 1200, -39], [-217, 1135, -42])),
    page("msk:medial-epicondyle", "Medial epicondyle", ball([-189, 1109, -36], 11)),
    page("msk:lateral-epicondyle", "Lateral epicondyle", ball([-247, 1114, -44], 9)),
    zone("Capitulum", ball([-239, 1104, -32], 11.5)),
    zone("Trochlea", rod(15.5, [-223, 1099, -36], [-209, 1097, -34])),
    zone("Olecranon fossa", ball([-215, 1118, -45], 9, [0, 0, -1])),
  ],
  "msk:radius": [
    page("s:head-of-radius", "Head", ball([-238, 1088, -31], 14)),
    zone("Neck", ball([-239, 1076, -28], 11.5)),
    page("s:radial-tuberosity", "Radial tuberosity", rod(7.5, [-235, 1061, -15], [-236, 1053, -13])),
    zone("Shaft", long(34, [-243, 1060, -22], [-252, 1000, -18], [-258, 960, -12], [-271, 880, 9])),
    page("s:radial-styloid", "Styloid process", ball([-286, 860, 17], 9)),
  ],
  "msk:ulna": [
    page("msk:olecranon", "Olecranon", rod(14, [-214, 1104, -51], [-214, 1096, -54])),
    zone("Trochlear notch", rod(12.8, [-226, 1099, -33], [-205, 1099, -33])),
    zone("Coronoid process", ball([-216, 1083, -26], 12.5)),
    zone("Radial notch", ball([-231, 1081, -36], 6.5)),
    zone("Shaft", long(34, [-221, 1070, -42], [-232, 1000, -25], [-237, 920, -2], [-244, 878, 11])),
    zone("Head", ball([-249, 867, 15], 10.5)),
    zone("Styloid process", ball([-244, 858, 11], 6.5)),
  ],
  "msk:scaphoid": [zone("Proximal pole", area([-260, 857, 15], 14)), zone("Waist", area([-269, 855, 18], 8)), zone("Distal pole", area([-278, 853, 21], 14))],
  "msk:hamate": [zone("Hook", rod(5, [-252, 840, 28], [-254, 840, 32])), zone("Body", area([-252, 840, 17], 30))],
  /* leg. The three bones of the hip meet in the socket, as they did before they joined. */
  "msk:hip-bone": [
    page("msk:ilium", "Ilium", area([-70, 888, -2.7], 200)),
    page("msk:ischium", "Ischium", area([-70, 850.3, -11.4], 200)),
    page("msk:pubis", "Pubis", area([-70, 849, 4.2], 200)),
    point("msk:acetabulum", "Acetabulum"),
    point("s:iliac-crest", "Iliac crest"),
    point("msk:asis", "Anterior superior iliac spine"),
    spot("Posterior superior iliac spine", [-46, 959, -87], [-0.1, 0.1, -1]),
    point("s:aiis", "Anterior inferior iliac spine"),
    point("msk:ischial-tuberosity", "Ischial tuberosity"),
    spot("Ischial spine", [-45, 866, -51], [0.4, 0, -0.9]),
    spot("Pubic tubercle", [-24, 853, 50], [0, 0.4, 0.9]),
    spot("Obturator foramen", [-38, 835, 0], [0.1, -0.2, 0.97], true),
  ],
  "msk:femur": [
    page("s:head-of-femur", "Head", ball([-79, 863, -4], 24.5)),
    page("s:neck-of-femur", "Neck", rod(20.5, [-100, 850, -10], [-108, 843, -13])),
    page("msk:greater-trochanter", "Greater trochanter", ball([-134, 842, -22], 22)),
    page("s:lesser-trochanter", "Lesser trochanter", ball([-92, 794, -25], 10.5)),
    page("s:linea-aspera", "Linea aspera", rod(3.5, [-110, 735, -21], [-105, 700, -17], [-98, 650, -18], [-95, 600, -20], [-92, 560, -23])),
    zone("Shaft", long(40, [-110, 800, -14], [-109, 740, -6], [-99, 660, -3], [-90, 580, -6], [-78, 490, -14])),
    zone("Medial epicondyle", ball([-34, 464, -28], 9)),
    zone("Lateral epicondyle", ball([-116, 461, -30], 9)),
    page("s:medial-condyle-femur", "Medial condyle", rod(21, [-49, 451, -42], [-52, 445, -22])),
    page("s:lateral-condyle-femur", "Lateral condyle", rod(20, [-101, 454, -42], [-99, 447, -22])),
    zone("Patellar surface", ball([-80, 455, 0], 18, [0, -0.2, 0.97])),
  ],
  "msk:patella": [zone("Base", rod(8, [-99, 463, 8], [-76, 463, 8])), zone("Articular surface", area([-85, 450, 0], 26, [0, 0, -1])), zone("Apex", ball([-87, 427, 5], 9))],
  "msk:tibia": [
    zone("Medial condyle", rod(18, [-54, 421, -47], [-54, 420, -17])),
    zone("Intercondylar eminence", ball([-71, 432, -31], 9)),
    zone("Lateral condyle", rod(19, [-98, 420, -44], [-96, 421, -15])),
    page("msk:tibial-tuberosity", "Tibial tuberosity", rod(8, [-86, 399, 2], [-85, 386, 4])),
    zone("Shaft", long(40, [-80, 378, -18], [-80, 300, -19], [-79, 230, -21], [-75, 105, -38])),
    page("msk:medial-malleolus", "Medial malleolus", ball([-52, 81, -34], 13.5)),
  ],
  "msk:fibula": [
    page("s:head-of-fibula", "Head", ball([-111, 408, -42], 18)),
    zone("Neck", ball([-109, 387, -45], 12)),
    zone("Shaft", long(34, [-109, 375, -45], [-109, 300, -44], [-102, 160, -49], [-98, 95, -49])),
    page("msk:lateral-malleolus", "Lateral malleolus", rod(16, [-102, 64, -49], [-99, 74, -46])),
  ],
  "msk:talus": [zone("Head", area([-74, 68, -10.5], 60)), zone("Neck", area([-74, 68, -23.5], 60)), zone("Body", area([-74, 68, -36.5], 60))],
  "msk:calcaneus": [zone("Calcaneal tuberosity", rod(22, [-70, 28, -80], [-74, 40, -82]), rod(14, [-64, 20, -66], [-82, 20, -70])), zone("Body", area([-80, 40, -45], 60)), zone("Sustentaculum tali", rod(9, [-60, 54, -42], [-61, 55, -34]))],
  "msk:medial-meniscus": [zone("Anterior horn", area([-62, 429, -20], 60)), zone("Body", area([-40, 429, -39], 60)), zone("Posterior horn", area([-62, 429, -58], 60))],
  "msk:lateral-meniscus": [zone("Anterior horn", area([-80, 432, -13], 60)), zone("Body", area([-112, 432, -29], 60)), zone("Posterior horn", area([-84, 432, -48], 60))],
  /* spine */
  "msk:intervertebral-disc": [zone("Annulus fibrosus", area([0, 1031, 0], 50)), zone("Nucleus pulposus", rod(10.5, [-5, 1033, -2], [5, 1033, -2]))],
  "msk:atlas": [
    zone("Anterior arch", rod(6, [0, 1541, 0], [-8, 1541, -2])),
    zone("Lateral masses", ball([-18, 1543, -14], 12)),
    zone("Transverse processes", rod(7, [-33, 1540, -11], [-39, 1541, -15], [-33, 1541, -19])),
    zone("Posterior arch", rod(8, [0, 1540, -43], [-12, 1541, -37], [-20, 1545, -28])),
  ],
  "msk:axis": [
    zone("Dens", rod(6.5, [0, 1549, -9], [0, 1542, -8])),
    zone("Body", ball([0, 1526, -6], 12)),
    zone("Superior articular facets", ball([-15, 1534, -10], 9, [-0.3, 0.95, 0])),
    zone("Transverse processes", ball([-24, 1518, -15], 6)),
    zone("Laminae", rod(7, [-7, 1520, -36], [-15, 1523, -27])),
    zone("Spinous process", rod(6.5, [0, 1512, -49], [0, 1519, -39])),
  ],
  "msk:sacrum": [
    zone("Promontory", rod(7, [0, 947, -6], [-17, 951, -9])),
    zone("Alae", ball([-46, 951, -32], 25)),
    zone("Superior articular processes", ball([-22, 974, -42], 12)),
    zone("Auricular surfaces", ball([-58, 937, -38], 20, [-1, 0, 0])),
    zone("Median sacral crest", rod(5, [0, 955, -66], [0, 930, -79], [0, 908, -91], [0, 893, -94])),
    zone("Apex", ball([0, 868, -82], 12)),
  ],
  /* skull and neck */
  "msk:frontal-bone": [zone("Squamous part", area([0, 1660, 60], 90)), zone("Orbital parts", ball([-28, 1612, 56], 20, [0, -1, 0]))],
  "msk:temporal-bones": [
    zone("Squamous part", area([-58, 1603, 10], 34)),
    zone("Zygomatic process", rod(7, [-62, 1577, 17], [-61, 1575, 30], [-59, 1579, 42])),
    zone("Petrous part", rod(11, [-20, 1576, 4], [-30, 1577, -3])),
    zone("Styloid process", rod(4, [-38, 1562, 0], [-39, 1549, 1])),
    zone("Mastoid process", ball([-57, 1567, -22], 13)),
  ],
  "msk:occipital-bone": [
    zone("Squamous part", area([0, 1605, -90], 70)),
    zone("External occipital protuberance", ball([0, 1587, -99], 8)),
    zone("Condyles", rod(6.5, [-15, 1553, -9], [-21, 1553, -22])),
    zone("Basilar part", rod(11, [0, 1580, 8], [0, 1569, -3])),
    spot("Foramen magnum", [0, 1562, -27], [0, -1, 0], true),
  ],
  "msk:sphenoid-bone": [
    zone("Body", area([0, 1590, 20], 60)),
    zone("Greater wings", area([-32, 1590, 26], 60)),
    zone("Lesser wings", rod(6.5, [-12, 1605, 23], [-14, 1606, 30], [-22, 1608, 35], [-32, 1611, 37], [-43, 1616, 38])),
    zone("Pterygoid processes", rod(11, [-17, 1573, 30], [-20, 1560, 30])),
  ],
  "msk:ethmoid-bone": [zone("Crista galli", rod(5, [0, 1603, 61], [0, 1599, 63])), zone("Cribriform plate", rod(4.6, [-3.5, 1595.5, 40], [-3.5, 1595.5, 64])), zone("Perpendicular plate", area([0, 1580, 55], 60)), zone("Labyrinths", area([-6.5, 1580, 55], 60))],
  "msk:maxilla": [
    zone("Frontal process", rod(9, [-7, 1601, 78], [-9, 1584, 80])),
    zone("Zygomatic process", ball([-42, 1565, 57], 11)),
    zone("Body", area([-26, 1566, 60], 40)),
    zone("Alveolar process", rod(8, [-4, 1545, 87], [-17, 1545, 79], [-26, 1546, 62], [-24, 1546, 48])),
    zone("Palatine process", rod(10, [-5, 1552, 74], [-6, 1553, 63])),
    { name: "Upper teeth", pieces: /^Upper/ },
  ],
  "msk:zygomatic-bones": [zone("Frontal process", rod(10, [-49, 1606, 64], [-49, 1592, 57])), zone("Temporal process", ball([-61, 1571, 36], 11)), zone("Body", area([-45, 1568, 60], 40))],
  "msk:mandible": [
    zone("Condylar process", rod(9, [-44, 1575, 6], [-43, 1567, 10])),
    zone("Coronoid process", ball([-41, 1563, 44], 11)),
    zone("Ramus", long(60, [-43, 1550, 25], [-43, 1536, 21])),
    zone("Angle", ball([-41, 1520, 16], 10)),
    zone("Body", long(60, [0, 1508, 78], [-33, 1514, 45])),
    { name: "Lower teeth", pieces: /^Lower/ },
  ],
  "s:hyoid": [zone("Body", area([0, 1497, 37], 30), long(30, [0, 1497, 37], [-11, 1497, 34])), zone("Lesser horns", ball([-15, 1504, 33], 3.6)), zone("Greater horns", long(30, [-18, 1500, 24], [-21, 1509, 4]))],
};

/** Parts that can only be seen with something above them turned to glass, and where to look from. */
export const OPENED: Record<string, { view: View; glass: (id: string, name: string) => boolean }> = {
  // The disc under L3, from above. The model's own nucleus is far too small, so it's painted on.
  "msk:intervertebral-disc": { view: { at: [0, 1.026, -0.006], r: 0.05, az: -25, el: 48 }, glass: (id, name) => /rib|costal|sternum/.test(id) || /^Vertebra ([CT]|L[1-3])|disc ([CT]|L1|L2)|pulposus/.test(name) },
};
/** Cards about several structures at once, with each in its own colour. */
const TOGETHER = ["msk:rotator-cuff", "msk:wrist-flexors", "msk:wrist-extensors", "msk:thenar-muscles", "msk:pes-anserinus", "msk:iliopsoas", "msk:hip-adductors", "msk:quadriceps", "msk:hamstrings", "msk:erector-spinae", "neuro:brachial-plexus", "neuro:lumbar-plexus", "neuro:sacral-plexus", "cardio:right-lung", "cardio:left-lung", "cardio:accessory-muscles-of-breathing"];
const SAME: Record<string, string> = { "found:cervical": "msk:cervical-vertebrae", "found:thoracic": "msk:thoracic-vertebrae", "found:lumbar": "msk:lumbar-vertebrae", "found:sacral": "msk:sacrum" };

export const PARTS: Record<string, readonly Part[]> = {
  ...DRAWN,
  ...REGIONS,
  "msk:medial-longitudinal-arch": GROUPS["msk:medial-longitudinal-arch"]!.map((of) => (of === "msk:metatarsals" ? { name: "1st to 3rd metatarsals", of, opens: of, pieces: /^(First|Second|Third)/ } : { name: structureById.get(of)!.name, of, opens: of })),
  ...Object.fromEntries(TOGETHER.map((id) => [id, GROUPS[id]!.map((of) => ({ name: structureById.get(of)!.name, of, opens: of }))])),
};
for (const [id, as] of Object.entries(SAME)) if (PARTS[as]) PARTS[id] = PARTS[as];

/** What the list of them is called, where some aren't strictly parts of it. */
export const headed = (id: string) => (/hippocampus|optic-nerve|plexus|midbrain|hypothalamus|iliocostalis|deltoid-ligament|pelvic-floor/.test(id) ? "Shown here" : "Its parts");

/** The parts of a structure, in the order they're listed. Empty if there are none to tell apart. With `into`, the parts of that part. */
export const partsIn = (id: string, into: number | null = null): readonly Part[] => (into === null ? PARTS[id] : PARTS[id]?.[into]?.inside?.parts) ?? [];

/** The order the colours are given out in, so that neighbours look different to everyone. */
const ORDER = [2, 3, 1, 4, 5, 7, 8, 9, 6, 10, 11, 12];
export const colourOf = (parts: readonly Part[], n: number): string | null => (parts[n]!.mark ? null : `--part-${parts[n]!.colour ?? ORDER[parts.slice(0, n).filter((p) => !p.mark).length % ORDER.length]!}`);

const model = pieces as Partial<Record<Pack, Record<string, string[]>>>;
const plans = new Map<string, Omit<Paint, "colours">>();
/** How to colour the parts of a structure in the 3D view. With `only`, just that one is coloured. With `into`, one part's own parts, and the rest is glass. */
export function paintFor(id: string, only: number | null = null, into: number | null = null): Paint | null {
  const parts = partsIn(id, into);
  if (!parts.length) return null;
  // The same plan each time, so that a change of colours is only that.
  const key = `${id} ${into ?? ""}`;
  let plan = plans.get(key);
  if (!plan) {
    const main = SAME[id] ?? id;
    const shapes = parts.flatMap((p, part) => (p.shapes ?? []).map((s) => ({ ...s, part })));
    const called = (nth: number, pack: Pack) => model[pack]?.[main]?.[nth] ?? "";
    const whole = into === null ? null : partsIn(id)[into]!;
    const of: Paint["of"] = (s, nth, pack) => {
      // A nerve's branches take its colour, if its card covers them too.
      let from = s;
      for (let n = structureById.get(from); n?.whole && !parts.some((p) => p.of === from); n = structureById.get(from)) from = n.from!;
      const other = parts.findIndex((p) => p.of === from);
      if (other >= 0) return parts[other]!.pieces?.test(model[pack]?.[s]?.[nth] ?? "") === false ? null : other;
      if (s !== main || (whole && !whole.pieces!.test(called(nth, pack)))) return null;
      const n = parts.findIndex((p) => p.pieces?.test(called(nth, pack)));
      return n >= 0 && !parts[n]!.shapes ? n : shapes.length ? "shapes" : null;
    };
    plans.set(key, (plan = { of, shapes, ...(OPENED[id] && { glass: (s, nth, pack) => OPENED[id]!.glass(s, model[pack]?.[s]?.[nth] ?? "") }), ...(whole && { glass: (s, nth, pack) => s !== main || !whole.pieces!.test(called(nth, pack)) }) }));
  }
  return { ...plan, colours: parts.map((_, n) => (only === null || only === n ? colourOf(parts, n) : null)) };
}

/** What to frame when a part marked out on a bone is picked out from the rest: the part and what's round it. */
export function closeTo(part: Part, from: View): View | null {
  if (!part.shapes) return null;
  const ends = part.shapes.flatMap((s) => [s.a, s.b ?? s.a]);
  // Its size is known only if it's a small feature. A wide area is whatever's left.
  if (!part.shapes.every((s) => s.over)) return null;
  const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(...ends.map((p) => p[k]!)))) as [number[], number[]];
  const r = Math.hypot(...hi.map((h, k) => h - lo[k]!)) / 2 + Math.max(...part.shapes.map((s) => s.r));
  if (r * 2.4 > from.r) return null;
  const side = from.at[0] > 0.01 ? -1 : 1;
  return { ...from, at: [((lo[0]! + hi[0]!) / 2) * side, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2], r: Math.min(from.r, Math.max(0.042, r * 2.8)) };
}

/** Whether a part is drawn at all with these files. The heart's own aorta, for one, stops short of the abdomen. */
export const drawnIn = (id: string, part: Part, packs: readonly Pack[]) => !part.pieces || packs.some((k) => model[k]?.[part.of ?? SAME[id] ?? id]?.some((name) => part.pieces!.test(name)));

/** Which part of its bone a landmark with a page of its own is, or -1. */
export const partNamed = (bone: string, mark: string) => partsIn(bone).findIndex((p) => p.opens === mark && !p.mark);
