import { GROUPS, partsOf, placeOf } from "./atlas/anatomy";
import { landmarkById } from "./atlas/structures";
import { cards } from "./content";
import type { Level } from "./progress";

export interface Region {
  name: string;
  topics: readonly string[];
}
type Spot = [x: number, y: number];

/** Topics counted in each part of the figure. The label sits beside it, with a line to the spot given for each side. */
export const REGIONS: readonly (Region & { front: Spot; back: Spot; side: "left" | "right" })[] = [
  { name: "Head", topics: ["skull"], front: [0.47, 0.055], back: [0.47, 0.05], side: "left" },
  { name: "Shoulder", topics: ["shoulder"], front: [0.748, 0.205], back: [0.749, 0.205], side: "right" },
  { name: "Trunk", topics: ["trunk", "axial"], front: [0.45, 0.33], back: [0.44, 0.3], side: "left" },
  { name: "Arm and hand", topics: ["arm", "upperbone"], front: [0.85, 0.41], back: [0.847, 0.42], side: "right" },
  { name: "Hip and thigh", topics: ["hip", "lowerbone"], front: [0.351, 0.6], back: [0.37, 0.56], side: "left" },
  { name: "Knee", topics: ["knee"], front: [0.614, 0.742], back: [0.62, 0.73], side: "right" },
  { name: "Ankle and foot", topics: ["ankle"], front: [0.38, 0.945], back: [0.385, 0.93], side: "left" },
];

/** The rest of neuro (cells, spinal cord, nerves, reflexes) has no place on the figure, so Progress lists it by topic. */
export const ORGANS: readonly (Region & { art: string })[] = [
  { name: "Brain", art: "brain", topics: ["brain", "cranial"] },
  { name: "Heart", art: "heart", topics: ["heart", "conduction", "haemo", "vessel"] },
  { name: "Lungs", art: "lungs", topics: ["airway", "lung", "volume", "gas"] },
];

const share = (topics: readonly string[], level: (id: string) => Level) => {
  const all = cards.filter((c) => topics.includes(c.topic));
  return all.reduce((n, c) => n + level(c.id), 0) / (2 * all.length);
};

/** The cards about each part of the model. Broad ones, such as the whole skeleton, would colour everything at once. */
const about = new Map<string, string[]>();
for (const c of cards) {
  if (c.deck !== "msk" || landmarkById.has(c.id) || partsOf(c.id).length > 6) continue;
  for (const p of GROUPS[c.id] ?? [c.id]) about.set(p, [...(about.get(p) ?? []), c.id]);
}

/** How much colour each part of the figure has earned: by its own card, or if it has none, by the topic it belongs to. */
export function colouring(level: (id: string) => Level): (part: string) => number {
  const topic = new Map<string, number>();
  return (part) => {
    const own = about.get(part);
    if (own) return [0, 0.5, 1][Math.max(...own.map(level))]!;
    const place = placeOf(part);
    if (!place) return 0;
    if (!topic.has(place.id)) topic.set(place.id, Math.round(share([place.topics[0]!], level) * 10) / 10);
    return topic.get(place.id)!;
  };
}
export const organShare = share;

/** Which region a part of the figure belongs to. */
export const regionOf = (part: string) => {
  const topic = cards.find((c) => c.id === (about.get(part) ?? [])[0])?.topic ?? placeOf(part)?.topics[0];
  return REGIONS.find((r) => r.topics.includes(topic!));
};
