import json from "../content/conditions.json";

/** The parts of a condition's page. It counts as read once all of them have been opened. */
export const TABS = ["Signs", "Tests", "Grade", "Treat", "Rehab"] as const;
export type Tab = (typeof TABS)[number];

/** Something a condition's page says. `src` names the pages it was checked against: scripts/check-content.mjs makes sure they exist. */
export interface Fact {
  t: string;
  src: string[];
}
export interface Stage {
  h: string;
  aim: Fact;
  /** `d` is a dose, and only there when a trial or a guideline gives one. */
  ex: { x: string; d?: string; src: string[] }[];
  note?: Fact;
}
export interface Condition {
  id: string;
  name: string;
  /** Other words to find it by. */
  also: string;
  topic: string;
  pic: string;
  /** The patient case it's the answer to. Never mentioned until that case has been finished. */
  case?: string;
  cards: string[];
  what: Fact;
  tells: Fact[];
  tests: (Fact & { h: string })[];
  testNote?: Fact;
  flags: Fact[];
  grades: { by: string; fig?: "fibres" | "slide" | "gap"; list: { h: string; n: string; t: string }[]; src: string[]; note?: Fact };
  treat: Fact[];
  stages: Stage[];
  stageNote?: Fact;
}
const data = json as unknown as { sources: Record<string, { n: string; u: string }>; list: Condition[] };
export const conditions = data.list;
export const sourceOf = data.sources;
export const conditionById = new Map(conditions.map((c) => [c.id, c]));
