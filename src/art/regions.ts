import type { OrganName } from "./Organ";

export interface Region {
  name: string;
  topics: readonly string[];
}

/** Topics counted in each part of the figure, and where its label sits and points. */
export const REGIONS: readonly (Region & { to: string; from: "left" | "right"; top: number })[] = [
  { name: "Shoulder", topics: ["shoulder"], to: "back,281,86", from: "right", top: 0 },
  { name: "Arm and hand", topics: ["arm", "upperbone"], to: "front,165,139", from: "left", top: 14.5 },
  { name: "Trunk", topics: ["trunk", "axial"], to: "front,129,126", from: "left", top: 29 },
  { name: "Hip and thigh", topics: ["hip", "lowerbone"], to: "back,288,188", from: "right", top: 59 },
  { name: "Knee", topics: ["knee"], to: "front,115,245", from: "left", top: 72.5 },
  { name: "Ankle and foot", topics: ["ankle"], to: "back,302,312", from: "right", top: 86 },
];

/** The rest of neuro (cells, spinal cord, nerves, reflexes) has no place on the figure, so Progress lists it by topic. */
export const ORGANS: readonly (Region & { art: OrganName })[] = [
  { name: "Brain", art: "brain", topics: ["brain", "cranial"] },
  { name: "Heart", art: "heart", topics: ["heart", "conduction", "haemo", "vessel"] },
  { name: "Lungs", art: "lungs", topics: ["airway", "lung", "volume", "gas"] },
];
