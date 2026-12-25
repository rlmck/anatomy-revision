import hand from "./hand.json";
import data from "./structures.json";

export type Pack = "body" | "nerves" | "vessels" | "heart" | "lungs" | "brain" | "hand";
export type Kind = "bone" | "muscle" | "tendon" | "cartilage" | "ligament" | "nerve" | "artery" | "vein" | "lung" | "airway" | "valve" | "skin" | "nail" | "pulley" | "sheath";

/** One named part of the 3D model. The name and shape come from the same labelled source. */
export interface Structure {
  /** The id of the card about it, or one of its own beginning with "s:". */
  id: string;
  name: string;
  kind: Kind;
  /** 0 is the skin, 1 is just under it, 3 is against the bone, 4 is bone and joint. */
  layer: 0 | 1 | 2 | 3 | 4;
  /** For a nerve or vessel, the one it comes from (or drains into): B is a branch, C the same one under a new name, D a vein draining. */
  from?: string;
  how?: "B" | "C" | "D";
  /** The card about the one it comes from covers it too. */
  whole?: boolean;
  /** Centre and size with the branches its card covers. */
  all?: [x: number, y: number, z: number, r: number];
  /** Centre and size, in metres, in each file it appears in. */
  at: Partial<Record<Pack, [x: number, y: number, z: number, r: number]>>;
}
/** A named point on a bone. */
export interface Landmark {
  id: string;
  name: string;
  at: [number, number, number];
  n: [number, number, number];
}

export const structures = data.structures as unknown as Structure[];
/** The skin, small ligaments and pulleys of the hand and wrist. They're only drawn on the pages about the hand, so they aren't in search or the atlas. */
export const handParts = hand.parts as unknown as Structure[];
/** Everything any of the files can draw. The hand's own parts come last, so that the files made before them still count from the same place. */
export const drawn: Structure[] = [...structures, ...handParts];
/** The model's own pointers for these end on a neighbour or an edge. Moved after checking them against labelled plates. */
const MOVED: Record<string, Pick<Landmark, "at" | "n">> = {
  "msk:pubis": { at: [-0.028, 0.85, 0.042], n: [0, 0.2, 0.98] },
  "msk:ischium": { at: [-0.066, 0.838, -0.042], n: [0, 0, -1] },
  "msk:ischial-tuberosity": { at: [-0.053, 0.808, -0.047], n: [0, -0.2, -0.98] },
  // Where the patellar ligament ends, not beside it.
  "msk:tibial-tuberosity": { at: [-0.0852, 0.384, 0.006], n: [-0.1, 0.1, 0.99] },
};
export const landmarks = (data.landmarks as unknown as Landmark[]).map((l) => ({ ...l, ...MOVED[l.id] }));
export const structureById = new Map(structures.map((s) => [s.id, s]));
export const landmarkById = new Map(landmarks.map((l) => [l.id, l]));
const files = { ...data.files, hand: hand.file } as unknown as Record<Pack, [name: string, bytes: number]>;
export const packUrl = (p: Pack) => `${import.meta.env.BASE_URL}atlas/${files[p][0]}`;
export const packs = Object.keys(files) as Pack[];
/** The bones of the skull. Pairs count twice, which makes 8 in the cranium and 14 in the face. */
export const CRANIUM = ["msk:frontal-bone", "msk:parietal-bones", "msk:temporal-bones", "msk:occipital-bone", "msk:sphenoid-bone", "msk:ethmoid-bone"];
export const FACE = ["msk:nasal-bones", "msk:lacrimal-bones", "msk:zygomatic-bones", "msk:maxilla", "msk:palatine-bones", "msk:inferior-nasal-conchae", "msk:vomer", "msk:mandible"];
export const SKULL = [...CRANIUM, ...FACE];
