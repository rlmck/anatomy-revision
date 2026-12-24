import { SKULL } from "./structures";
import type { View } from "./viewer";

/** Where bones meet. The model has no joints of its own, so each point was measured halfway between the two bones. */
export interface Joint {
  /** The id of the card about it, or one of its own beginning with "j:". */
  id: string;
  name: string;
  /** The type of joint, and what meets there. Left out when a card says it. */
  what?: string;
  /** The card about its type. */
  type?: string;
  /** One of the smaller joints, shown only when asked for. */
  small?: boolean;
  /** On the front of the chest, so it isn't named from behind. */
  front?: boolean;
  /** The structures that meet. */
  bones: readonly string[];
  /** On the right side or the midline. The first is where the word points. The fourth number is how far the colour spreads, and is negative for a flat disc. */
  at: readonly (readonly [x: number, y: number, z: number, r: number])[];
  /** Bones in the way, which turn to glass. */
  clear?: readonly string[];
  /** How much to show, and from where. */
  view: { r: number; az: number; el?: number; at?: View["at"] };
}
type At = Joint["at"][number];

const FINGERS = ["msk:metacarpals", "s:phalanges-hand"];
const TOES = ["msk:metatarsals", "s:phalanges-foot"];
const CARPALS = ["msk:scaphoid", "s:lunate-bone", "s:triquetrum-bone", "s:pisiform-bone", "s:trapezium-bone", "s:trapezoid-bone", "s:capitate-bone", "s:hamate-bone"];
const SPINE = ["msk:cervical-vertebrae", "msk:thoracic-vertebrae", "msk:lumbar-vertebrae"];
const same = (r: number, pts: readonly [number, number, number][]): At[] => pts.map((p) => [...p, r]);

export const JOINTS: readonly Joint[] = [
  /* shoulder and arm */
  { id: "msk:glenohumeral-joint", name: "Glenohumeral joint", bones: ["msk:humerus", "msk:scapula"], at: [[-0.1495, 1.3761, -0.0368, 0.024]], view: { r: 0.075, az: 0 } },
  { id: "msk:acromioclavicular-joint", name: "Acromioclavicular joint", bones: ["msk:clavicle", "msk:scapula"], at: [[-0.1514, 1.4152, -0.0361, 0.013]], view: { r: 0.06, az: -20, el: 25 } },
  { id: "j:sternoclavicular", name: "Sternoclavicular joint", what: "Saddle joint between the clavicle and the sternum", type: "msk:saddle-joint", bones: ["msk:clavicle", "msk:sternum"], at: [[-0.0183, 1.3944, 0.0392, 0.015]], view: { r: 0.075, az: -5 } },
  { id: "j:elbow", name: "Elbow joint", what: "Hinge joint between the humerus and the radius and ulna", type: "msk:hinge-joint", bones: ["msk:humerus", "msk:ulna", "msk:radius"], at: [[-0.223, 1.096, -0.035, 0.022]], view: { r: 0.075, az: 0 } },
  { id: "j:wrist", name: "Wrist joint", what: "Condyloid joint between the radius and the first row of carpal bones", type: "msk:condyloid-joint", bones: ["msk:radius", "msk:scaphoid", "s:lunate-bone", "s:triquetrum-bone"], at: [[-0.2655, 0.8595, 0.0165, 0.016]], view: { r: 0.06, az: 0 } },
  { id: "j:thumb-base", name: "Carpometacarpal joint of the thumb", what: "Saddle joint between the trapezium and the first metacarpal", type: "msk:saddle-joint", bones: ["s:trapezium-bone", "msk:metacarpals"], at: [[-0.2864, 0.8423, 0.0276, 0.0105]], view: { r: 0.05, az: -20 } },
  { id: "j:knuckles", name: "Metacarpophalangeal joints (knuckles)", what: "Condyloid joints between the metacarpals and the first bones of the fingers", type: "msk:condyloid-joint", bones: FINGERS, at: same(0.0095, [[-0.2746, 0.7706, 0.0389], [-0.2958, 0.7691, 0.0386], [-0.2551, 0.7753, 0.0391], [-0.2372, 0.7824, 0.0417]]), view: { r: 0.075, az: 180 } },
  { id: "j:finger-middle", name: "Proximal interphalangeal joints", what: "Hinge joints in the middle of each finger", type: "msk:hinge-joint", bones: ["s:phalanges-hand"], at: same(0.0075, [[-0.2814, 0.7323, 0.0625], [-0.3093, 0.7351, 0.0553], [-0.2569, 0.7384, 0.0603], [-0.2335, 0.7521, 0.0586]]), view: { r: 0.07, az: 180, el: -20 } },
  { id: "j:finger-end", name: "Distal interphalangeal joints", what: "Hinge joints near the tip of each finger", type: "msk:hinge-joint", bones: ["s:phalanges-hand"], at: same(0.0065, [[-0.2846, 0.7102, 0.0813], [-0.316, 0.7198, 0.0722], [-0.2577, 0.7183, 0.0814], [-0.2304, 0.7352, 0.0711]]), view: { r: 0.07, az: 180, el: -40 } },
  { id: "j:proximal-radioulnar", name: "Proximal radioulnar joint", what: "Pivot joint where the head of the radius turns against the ulna", type: "msk:pivot-joint", small: true, bones: ["msk:radius", "msk:ulna"], at: [[-0.2282, 1.0838, -0.0318, 0.011]], view: { r: 0.06, az: 0 } },
  { id: "j:distal-radioulnar", name: "Distal radioulnar joint", what: "Pivot joint where the lower end of the radius turns round the ulna", type: "msk:pivot-joint", small: true, bones: ["msk:radius", "msk:ulna"], at: [[-0.2551, 0.8662, 0.016, 0.0095]], view: { r: 0.05, az: 0 } },
  { id: "j:midcarpal", name: "Midcarpal joint", what: "Joint between the two rows of carpal bones", small: true, bones: CARPALS, at: same(0.0085, [[-0.2611, 0.8479, 0.0195], [-0.2745, 0.847, 0.021], [-0.25, 0.846, 0.021]]), view: { r: 0.045, az: 0 } },
  { id: "j:carpometacarpal", name: "Carpometacarpal joints of the fingers", what: "Plane joints between the carpal bones and the metacarpals", type: "msk:plane-joint", small: true, bones: ["s:trapezoid-bone", "s:capitate-bone", "s:hamate-bone", "msk:metacarpals"], at: same(0.0075, [[-0.2669, 0.834, 0.0185], [-0.2769, 0.835, 0.0197], [-0.256, 0.8333, 0.0194], [-0.2489, 0.835, 0.0239]]), view: { r: 0.05, az: 180 } },
  { id: "j:thumb-knuckle", name: "Metacarpophalangeal joint of the thumb", what: "Joint between the first metacarpal and the first bone of the thumb", small: true, bones: FINGERS, at: [[-0.3142, 0.8133, 0.0487, 0.0095]], view: { r: 0.05, az: -30 } },
  { id: "j:thumb-end", name: "Interphalangeal joint of the thumb", what: "Hinge joint between the two bones of the thumb", type: "msk:hinge-joint", small: true, bones: ["s:phalanges-hand"], at: [[-0.3248, 0.7881, 0.062, 0.008]], view: { r: 0.05, az: -30 } },
  /* head and trunk */
  { id: "j:jaw", name: "Temporomandibular joint", what: "Joint between the lower jaw and the temporal bone, just in front of the ear", bones: ["s:mandible", "s:temporal-bones"], at: [[-0.047, 1.5735, 0.0043, 0.012]], view: { r: 0.075, az: -80 } },
  { id: "j:atlanto-occipital", name: "Atlanto-occipital joints", what: "Condyloid joints between the skull and the atlas (C1). They let you nod", type: "msk:condyloid-joint", bones: ["s:occipital-bone", "msk:atlas"], at: [[-0.0191, 1.5509, -0.0165, 0.011]], view: { r: 0.06, az: -150, el: -5 } },
  { id: "j:atlanto-axial", name: "Atlantoaxial joint", what: "Pivot joint between the atlas (C1) and the axis (C2). It lets you turn your head", type: "msk:pivot-joint", bones: ["msk:atlas", "msk:axis"], at: [[0, 1.5414, -0.0026, 0.0095]], clear: [...SKULL, "s:nasal-cartilages", "s:hyoid"], view: { r: 0.055, az: -20, el: 8 } },
  { id: "j:intervertebral", name: "Intervertebral joints", what: "Cartilaginous joints between the bodies of the vertebrae, with a disc in each", type: "msk:cartilaginous-joint", bones: [...SPINE, "msk:axis", "msk:sacrum", "msk:intervertebral-disc"], at: ([[1.0664, -0.0006, 0.0229], [1.03, -0.0002, 0.0231], [0.9964, -0.0052, 0.0252], [0.9618, -0.0152, 0.0251], [1.1004, -0.0049, 0.0215], [1.1325, -0.0129, 0.0221], [1.1652, -0.0216, 0.0211], [1.1961, -0.0305, 0.0202], [1.2246, -0.0381, 0.0185], [1.2533, -0.0439, 0.0189], [1.2805, -0.0483, 0.0178], [1.3085, -0.0509, 0.0169], [1.3355, -0.0498, 0.016], [1.3611, -0.0475, 0.0162], [1.3839, -0.0411, 0.0167], [1.4048, -0.0328, 0.0172], [1.4248, -0.0258, 0.0166], [1.4423, -0.0194, 0.0169], [1.4559, -0.0144, 0.0151], [1.4705, -0.0104, 0.0156], [1.4861, -0.0086, 0.0136], [1.5029, -0.008, 0.0121], [1.5183, -0.0088, 0.0121]] as const).map(([y, z, r]): At => [0, y, z, -r * 1.12]), view: { r: 0.12, az: -65, at: [0, 1.05, -0.02] } },
  { id: "j:facet", name: "Facet joints", what: "Plane joints between the arches at the back of the vertebrae", type: "msk:plane-joint", bones: [...SPINE, "msk:axis", "msk:sacrum"], at: same(0.0095, [[-0.0171, 1.0293, -0.0358], [-0.0154, 1.0561, -0.0372], [-0.0222, 1.0019, -0.0379], [-0.0224, 0.9745, -0.0429], [-0.0136, 1.0875, -0.0402], [-0.0135, 1.1193, -0.0489], [-0.0154, 1.1584, -0.0548], [-0.0119, 1.1911, -0.0624], [-0.0149, 1.2214, -0.0687], [-0.0112, 1.2499, -0.0744], [-0.0141, 1.2796, -0.0778], [-0.0129, 1.3093, -0.0792], [-0.0123, 1.3398, -0.0755], [-0.0145, 1.3692, -0.0698], [-0.0131, 1.3909, -0.0639], [-0.0119, 1.4128, -0.0555], [-0.017, 1.4312, -0.0462], [-0.0188, 1.4495, -0.0386], [-0.0194, 1.4613, -0.0304], [-0.0184, 1.4748, -0.0262], [-0.0162, 1.4874, -0.0252], [-0.0183, 1.5006, -0.0241], [-0.0181, 1.5154, -0.0246]]), view: { r: 0.1, az: -150, at: [0, 1.03, -0.03] } },
  { id: "j:sacroiliac", name: "Sacroiliac joint", what: "Joint between the sacrum and the hip bone, with very little movement", bones: ["msk:sacrum", "msk:hip-bone"], at: [[-0.0506, 0.9265, -0.0396, 0.03]], view: { r: 0.13, az: 180, at: [-0.02, 0.915, -0.04] } },
  { id: "j:pubic-symphysis", name: "Pubic symphysis", what: "Cartilaginous joint where the two hip bones meet at the front", type: "msk:cartilaginous-joint", bones: ["msk:hip-bone", "s:interpubic-disc", "s:pubic-symphysis"], at: [[0, 0.8443, 0.0445, 0.016]], view: { r: 0.08, az: 0 } },
  { id: "j:manubriosternal", name: "Manubriosternal joint", what: "Cartilaginous joint between the top two parts of the sternum", type: "msk:cartilaginous-joint", small: true, front: true, bones: ["msk:sternum"], at: [[0, 1.3538, 0.0778, 0.012]], view: { r: 0.08, az: -10 } },
  { id: "j:sternocostal", name: "Sternocostal joints", what: "Joints between the sternum and the cartilage of the upper seven ribs", small: true, front: true, bones: ["msk:sternum", "s:costal-cartilages"], at: same(0.0095, [[-0.0194, 1.2987, 0.0918], [-0.0179, 1.3224, 0.0859], [-0.0216, 1.2724, 0.0995], [-0.0146, 1.3553, 0.0761], [-0.0184, 1.2545, 0.106], [-0.0118, 1.2424, 0.106], [-0.0257, 1.385, 0.0463]]), view: { r: 0.1, az: 0, at: [-0.02, 1.31, 0.09] } },
  { id: "j:costovertebral", name: "Costovertebral joints", what: "Plane joints between the heads of the ribs and the bodies of the thoracic vertebrae", type: "msk:plane-joint", small: true, bones: ["msk:true-ribs", "msk:false-ribs", "msk:floating-ribs", "msk:thoracic-vertebrae"], at: same(0.0085, [[-0.0176, 1.3052, -0.0692], [-0.0175, 1.4377, -0.0243], [-0.0177, 1.4253, -0.0335], [-0.0175, 1.4076, -0.0451], [-0.0161, 1.3816, -0.0476], [-0.0161, 1.3579, -0.0583], [-0.0159, 1.3316, -0.0605], [-0.0176, 1.2754, -0.0673], [-0.0192, 1.2457, -0.0523], [-0.0188, 1.2175, -0.0461], [-0.0198, 1.1837, -0.0407], [-0.0201, 1.1476, -0.0315]]), view: { r: 0.075, az: -18, el: 32, at: [-0.02, 1.3, -0.06] } },
  { id: "j:costotransverse", name: "Costotransverse joints", what: "Plane joints between the upper ten ribs and the transverse processes of the thoracic vertebrae", type: "msk:plane-joint", small: true, bones: ["msk:true-ribs", "msk:false-ribs", "msk:thoracic-vertebrae"], at: same(0.009, [[-0.0341, 1.2993, -0.0816], [-0.0325, 1.4428, -0.033], [-0.0301, 1.43, -0.042], [-0.0317, 1.4114, -0.0583], [-0.0344, 1.3873, -0.0702], [-0.0357, 1.3569, -0.0761], [-0.0353, 1.3309, -0.0834], [-0.0321, 1.2688, -0.0807], [-0.0333, 1.2378, -0.0758], [-0.0356, 1.2072, -0.0693]]), view: { r: 0.075, az: 180, at: [-0.02, 1.3, -0.08] } },
  { id: "j:sacrococcygeal", name: "Sacrococcygeal joint", what: "Cartilaginous joint between the sacrum and the coccyx", type: "msk:cartilaginous-joint", small: true, bones: ["msk:sacrum", "s:coccyx"], at: [[0, 0.8636, -0.0792, 0.013]], view: { r: 0.08, az: 180 } },
  /* hip and leg */
  { id: "msk:hip-joint", name: "Acetabulofemoral joint (hip)", bones: ["msk:hip-bone", "msk:femur"], at: [[-0.077, 0.873, 0.002, 0.03]], view: { r: 0.1, az: -10 } },
  { id: "msk:knee-joint", name: "Tibiofemoral joint (knee)", bones: ["msk:femur", "msk:tibia"], at: [[-0.05, 0.426, -0.024, 0.026], [-0.086, 0.432, -0.024, 0.026]], view: { r: 0.09, az: -20 } },
  { id: "msk:patellofemoral-joint", name: "Patellofemoral joint", bones: ["msk:patella", "msk:femur"], at: [[-0.0838, 0.4561, 0.0027, 0.018]], view: { r: 0.07, az: -60 } },
  { id: "msk:talocrural-joint", name: "Talocrural joint (ankle)", bones: ["msk:tibia", "msk:fibula", "msk:talus"], at: [[-0.076, 0.0825, -0.032, 0.022]], view: { r: 0.07, az: -12 } },
  { id: "msk:subtalar-joint", name: "Subtalar joint", bones: ["msk:talus", "msk:calcaneus"], at: [[-0.08, 0.055, -0.042, 0.02]], view: { r: 0.06, az: -90 } },
  { id: "j:toe-knuckles", name: "Metatarsophalangeal joints", what: "Condyloid joints between the metatarsals and the first bones of the toes", type: "msk:condyloid-joint", bones: TOES, at: same(0.0095, [[-0.0709, 0.0221, 0.0817], [-0.093, 0.0214, 0.0837], [-0.107, 0.0191, 0.0791], [-0.1194, 0.0187, 0.0706], [-0.1324, 0.0162, 0.0577]]), view: { r: 0.075, az: -20, el: 55 } },
  { id: "j:proximal-tibiofibular", name: "Proximal tibiofibular joint", what: "Plane joint between the head of the fibula and the tibia", type: "msk:plane-joint", small: true, bones: ["msk:tibia", "msk:fibula"], at: [[-0.106, 0.4094, -0.0405, 0.015]], view: { r: 0.07, az: -60 } },
  { id: "j:distal-tibiofibular", name: "Distal tibiofibular joint", what: "Fibrous joint between the lower ends of the tibia and fibula", type: "msk:fibrous-joint", small: true, bones: ["msk:tibia", "msk:fibula"], at: [[-0.0921, 0.0938, -0.0422, 0.0155]], view: { r: 0.06, az: -25 } },
  { id: "j:talonavicular", name: "Talonavicular joint", what: "Joint between the head of the talus and the navicular bone", small: true, bones: ["msk:talus", "s:navicular-bone"], at: [[-0.0785, 0.0669, -0.0112, 0.0165]], view: { r: 0.06, az: -40, el: 40 } },
  { id: "j:calcaneocuboid", name: "Calcaneocuboid joint", what: "Joint between the calcaneus and the cuboid bone", small: true, bones: ["msk:calcaneus", "s:cuboid-bone"], at: [[-0.0911, 0.047, -0.0203, 0.0145]], view: { r: 0.06, az: -80, el: 15 } },
  { id: "j:cuneonavicular", name: "Cuneonavicular joint", what: "Plane joint between the navicular bone and the three cuneiform bones", type: "msk:plane-joint", small: true, bones: ["s:navicular-bone", "s:cuneiforms"], at: [[-0.0779, 0.0615, 0.003, 0.0135]], view: { r: 0.055, az: 0, el: 55 } },
  { id: "j:tarsometatarsal", name: "Tarsometatarsal joints", what: "Plane joints between the cuneiform and cuboid bones and the metatarsals", type: "msk:plane-joint", small: true, bones: ["s:cuneiforms", "s:cuboid-bone", "msk:metatarsals"], at: same(0.0095, [[-0.0869, 0.0554, 0.0177], [-0.0731, 0.0476, 0.0255], [-0.0964, 0.0481, 0.0158], [-0.1021, 0.041, 0.0084], [-0.1069, 0.0339, -0.0007]]), view: { r: 0.065, az: -20, el: 55 } },
  { id: "j:toe-joints", name: "Interphalangeal joints of the toes", what: "Hinge joints between the bones of each toe", type: "msk:hinge-joint", small: true, bones: ["s:phalanges-foot"], at: same(0.0062, [[-0.078, 0.0159, 0.1109], [-0.0993, 0.0165, 0.1105], [-0.115, 0.015, 0.1049], [-0.1284, 0.0139, 0.0931], [-0.14, 0.0124, 0.081], [-0.1034, 0.0141, 0.1248], [-0.1181, 0.0134, 0.1198], [-0.1319, 0.0137, 0.1049], [-0.1422, 0.012, 0.0863]]), view: { r: 0.06, az: -15, el: 60 } },
];
export const jointById = new Map(JOINTS.map((j) => [j.id, j]));

/** What to frame for a joint. */
export function viewOfJoint(j: Joint): View {
  const mid = [0, 1, 2].map((k) => j.at.reduce((s, p) => s + p[k]!, 0) / j.at.length) as View["at"];
  return { at: j.view.at ?? mid, r: j.view.r, az: j.view.az, el: j.view.el ?? 0 };
}
/** Most points the 3D view can colour at once. */
export const MOST_POINTS = 72;
/** The points to colour in for some joints. Those nearest a place come first, in case there are more than can be drawn. */
export const pointsOf = (joints: readonly Joint[], near?: readonly number[]): At[] => {
  const all = joints.flatMap((j) => j.at);
  const far = (p: At) => (near ? Math.hypot(p[0] - near[0]!, p[1] - near[1]!, p[2] - near[2]!) : 0);
  return (near ? [...all].sort((a, b) => far(a) - far(b)) : all).slice(0, MOST_POINTS);
};
