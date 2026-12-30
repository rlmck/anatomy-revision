import { boneOf, GROUPS, partsOf } from "./atlas/anatomy";
import { landmarkById } from "./atlas/structures";
import { cardById } from "./content";
import { pictures } from "./Plate";
import type { Step } from "./session";

/** What each numbered picture shows, said in a way that names nothing in it. */
export const SCENES: Record<string, { region: string; view: string }> = {
  l1: { region: "shoulder", view: "From behind, just under the skin" },
  l2: { region: "shoulder", view: "From behind, one layer down" },
  l3: { region: "shoulder", view: "From the front, just under the skin" },
  l4: { region: "shoulder", view: "From the front, with the ribs taken away" },
  l5: { region: "shoulder", view: "From the side" },
  l6: { region: "shoulder", view: "Bones, from behind" },
  l7: { region: "shoulder", view: "Bones, from the front" },
  t1: { region: "hip", view: "From the front, just under the skin" },
  t2: { region: "hip", view: "From behind, just under the skin" },
  t3: { region: "hip", view: "From behind, one layer down" },
  t4: { region: "hip", view: "From behind, close to the bone" },
  t5: { region: "hip", view: "From the side" },
  t6: { region: "hip", view: "Bones, from the front" },
  t7: { region: "hip", view: "Bones, from behind" },
  k1: { region: "knee", view: "From the front, just under the skin" },
  k2: { region: "knee", view: "From behind, just under the skin" },
  k3: { region: "knee", view: "Down to the bone, from the front" },
  k4: { region: "knee", view: "Down to the bone, from behind" },
  k5: { region: "knee", view: "From the outer side" },
  k6: { region: "knee", view: "From the inner side" },
  a1: { region: "ankle", view: "From the front, just under the skin" },
  a2: { region: "ankle", view: "From behind, a little to the outer side" },
  a3: { region: "ankle", view: "From the outer side" },
  a4: { region: "ankle", view: "From behind, close to the bone" },
  a5: { region: "ankle", view: "Down to the bone, from the outer side" },
  a6: { region: "ankle", view: "Down to the bone, from the inner side" },
  a7: { region: "ankle", view: "From underneath" },
  h1: { region: "arm", view: "The right arm from the front, just under the skin" },
  h2: { region: "arm", view: "The right arm from behind, just under the skin" },
  h3: { region: "arm", view: "The right forearm and palm, just under the skin" },
  h4: { region: "arm", view: "The right elbow from the outer side, close to the bone" },
  h5: { region: "arm", view: "Bones of the right wrist and hand, palm forwards" },
  h6: { region: "arm", view: "Bones of the right elbow, from behind" },
  h7: { region: "arm", view: "Bones of the right elbow, from the front and a little to the inner side" },
  p1: { region: "pelvis", view: "Bones, from the front" },
  p2: { region: "pelvis", view: "Bones, from behind" },
  p3: { region: "pelvis", view: "From the front, with the belly wall taken away" },
  p4: { region: "pelvis", view: "Bones from the side, with the leg taken away" },
  p5: { region: "pelvis", view: "From underneath, close to the bone" },
  p6: { region: "pelvis", view: "From the side, one layer down" },
  p7: { region: "pelvis", view: "From the side, close to the bone" },
};

const LIMB = new Set(["knee", "ankle", "arm"]);
/**
 * Which side a picture is seen from once it's been turned, in degrees round the body and up or down. With one right
 * limb the sides are its outer and inner ones, and otherwise they're the body's right and left.
 */
export function seenFrom(scene: string, az: number, el: number): string {
  if (Math.abs(el) >= 45) return el > 0 ? "Now from above" : "Now from underneath";
  const a = ((((az + 180) % 360) + 360) % 360) - 180;
  const side = LIMB.has(SCENES[scene]!.region) ? (a < 0 ? "outer" : "inner") : a < 0 ? "right" : "left";
  const off = Math.abs(a);
  if (off <= 22.5) return "Now from the front";
  if (off >= 157.5) return "Now from behind";
  if (off > 67.5 && off < 112.5) return `Now from the ${side} side`;
  return `Now from ${off < 90 ? "the front" : "behind"}, turned to the ${side} side`;
}

/** What could look like a fault in the picture, once it's answered. The fact and its source are in content/joints.json. */
export const NOTES: Record<string, string> = { "msk:mcl": "The strip behind it is its deep part, tied to the medial meniscus." };

/** Muscles with no card of their own that a card covers as a group. */
const GROUPED = new Map(["msk:hip-adductors", "msk:iliopsoas", "msk:quadriceps", "msk:wrist-flexors", "msk:wrist-extensors", "msk:thenar-muscles"].flatMap((id) => GROUPS[id]!.map((part) => [part, id] as const)));
const cardFor = (part: string) => (cardById.has(part) ? part : GROUPED.get(part));

export interface Target {
  /** The card. */
  id: string;
  scene: string;
  at: [x: number, y: number];
}
const targets: Target[] = Object.keys(SCENES).flatMap((scene) => {
  const seen = new Set<string>();
  return Object.entries(pictures[scene]?.targets ?? {}).flatMap(([part, at]) => {
    const id = cardFor(part);
    if (!id || seen.has(id) || cardById.get(id)!.deck !== "msk") return [];
    seen.add(id);
    return [{ id, scene, at }];
  });
});
const byCard = new Map<string, Target[]>();
for (const t of targets) byCard.set(t.id, [...(byCard.get(t.id) ?? []), t]);

export const canLabel = (id: string) => byCard.has(id);
export const targetsIn = (scene: string) => targets.filter((t) => t.scene === scene);
export const targetOf = (id: string, scene: string) => targetsIn(scene).find((t) => t.id === id);

/** Everything a card covers, so a tap on any of the hamstrings counts as the hamstrings. */
const covers = (id: string) => new Set([id, ...partsOf(id).map((p) => p.id)]);
/** Whether what was tapped or chosen answers the question. */
export const names = (asked: string, given: string) => asked === given || covers(asked).has(given);
/** Two names that could both be right for one spot, such as a bone and a bump on it. */
const SAME_PLACE = [["msk:ischium", "msk:ischial-tuberosity"], ["msk:ilium", "msk:asis"]];
export const overlap = (a: string, b: string) => {
  if (SAME_PLACE.some((pair) => pair.includes(a) && pair.includes(b))) return true;
  const [x, y] = [covers(a), covers(b)];
  return [...x].some((i) => y.has(i)) || (landmarkById.has(a) && boneOf(a)?.id === b) || (landmarkById.has(b) && boneOf(b)?.id === a);
};

/** Four names for one pointer: the right one, and three others that are in the picture or easily mixed up with it. */
export function choices(id: string, scene: string, random: () => number): string[] {
  const card = cardById.get(id)!;
  const bone = landmarkById.has(id) || partsOf(id).some((p) => p.kind === "bone");
  const alike = (x: string) => (landmarkById.has(x) || partsOf(x).some((p) => p.kind === "bone")) === bone && partsOf(x).length + (landmarkById.has(x) ? 1 : 0) > 0;
  const named = (card.confuse ?? []).filter((x) => alike(x) && !overlap(x, id));
  const here = targetsIn(scene).map((t) => t.id).filter((x) => x !== id && alike(x) && !overlap(x, id));
  const mix = <T,>(a: T[]) => a.map((v) => [random(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const wrong: string[] = [];
  // Mostly from the picture itself, so there's nothing to rule out by where it is in the body.
  for (const x of [...mix(here.filter((h) => named.includes(h))), ...mix(here), ...mix(named)]) if (wrong.length < 3 && !wrong.includes(x) && !wrong.some((w) => overlap(w, x))) wrong.push(x);
  return mix([id, ...wrong]);
}

/** Too thin to tap fairly with a finger. */
export const THIN = new Set(["msk:mcl", "msk:lcl", "msk:atfl", "msk:scaphoid"]);

/** Pictures that show a part edge on, so they don't ask for it. */
const EDGE_ON: Record<string, string> = { "msk:mcl": "k4" };

/** Turns cards, most wanted first, into questions. It keeps to a few pictures so each can be looked at properly. */
export function labelSteps(ids: readonly string[], most: number, random: () => number): Step[] {
  const wanted = ids.filter(canLabel).slice(0, most);
  const uses = new Map<string, number>();
  const steps = wanted.map((id): Step => {
    const all = byCard.get(id)!.filter((t) => EDGE_ON[id] !== t.scene);
    const best = all.map((t) => ({ t, n: (uses.get(t.scene) ?? 0) + random() * 0.9 + all.length * 0.01 })).sort((a, b) => b.n - a.n)[0]!.t;
    uses.set(best.scene, (uses.get(best.scene) ?? 0) + 1);
    const options = choices(id, best.scene, random);
    // A bump is too small to be fair to tap, and a pointer needs enough names to choose from.
    const how = landmarkById.has(id) || THIN.has(id) || (options.length === 4 && random() < 0.5) ? "name" : "tap";
    return { kind: "label", id, side: "definition", scene: best.scene, how, ...(how === "name" && { options }) };
  });
  return steps.sort((a, b) => a.scene!.localeCompare(b.scene!));
}
