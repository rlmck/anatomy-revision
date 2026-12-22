import type { View } from "./Body";
import views from "./views.json";

/**
 * Which shapes in the body figure belong to which card. Only muscles that can be told apart in the artwork are listed:
 * deep ones, and strips whose name isn't certain, are left out and their cards show no picture.
 */
export const SHAPES: Record<string, { view: View; shapes: string[]; also?: string[] }> = {
  "msk:deltoid": { view: "back", shapes: ["156"], also: ["79d"] },
  "msk:trapezius": { view: "back", shapes: ["167"], also: ["72"] },
  "msk:infraspinatus": { view: "back", shapes: ["139"] },
  "msk:latissimus-dorsi": { view: "back", shapes: ["140"] },
  "msk:pectoralis-major": { view: "front", shapes: ["82", "79p"] },
  "msk:teres-major": { view: "back", shapes: ["137"] },
  "msk:biceps-brachii": { view: "front", shapes: ["86"] },
  "msk:brachialis": { view: "front", shapes: ["84"] },
  "msk:brachioradialis": { view: "front", shapes: ["85"] },
  "msk:pronator-teres": { view: "front", shapes: ["83"] },
  "msk:triceps-brachii": { view: "back", shapes: ["153", "154"], also: ["81"] },
  "msk:rectus-abdominis": { view: "front", shapes: ["91", "92", "93", "94"] },
  "msk:external-oblique": { view: "front", shapes: ["71"], also: ["133"] },
  "msk:gluteus-maximus": { view: "back", shapes: ["132x"] },
  "msk:gluteus-medius": { view: "back", shapes: ["132m"], also: ["28"] },
  "msk:hip-adductors": { view: "front", shapes: ["23"] },
  "msk:tensor-fasciae-latae": { view: "front", shapes: ["29"] },
  "msk:sartorius": { view: "front", shapes: ["32"] },
  "msk:quadriceps": { view: "front", shapes: ["22", "25"], also: ["123"] },
  "msk:rectus-femoris": { view: "front", shapes: ["25"] },
  "msk:hamstrings": { view: "back", shapes: ["124", "125", "126", "119"] },
  "msk:biceps-femoris": { view: "back", shapes: ["125", "119"] },
  "msk:semitendinosus": { view: "back", shapes: ["126"] },
  "msk:semimembranosus": { view: "back", shapes: ["124"] },
  "msk:gastrocnemius": { view: "back", shapes: ["171", "172"] },
  "msk:tibialis-anterior": { view: "front", shapes: ["14"] },
};

/** For the close-up on an answer: the part of the figure to show, and where the line from the name should end. */
export const VIEWS = views as unknown as Record<string, { box: string; at: [number, number] }>;

/** Fills for the whole figure, given the cards learnt so far. */
export function learntShapes(learnt: (id: string) => boolean): Set<string> {
  return new Set(Object.entries(SHAPES).flatMap(([id, m]) => (learnt(id) ? [...m.shapes, ...(m.also ?? [])] : [])));
}
