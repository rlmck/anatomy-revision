import json from "../content/guides.json";

/** One thing a guide says. `from` lists the checked cards it comes from: scripts/check-content.mjs makes sure they exist. */
export interface Said {
  t: string;
  from: string[];
}
export interface GuideText {
  big: Said[];
  /** A drawing that explains an idea, for topics that need one. See src/figures. */
  figure?: string;
  groups: (Said & { name: string; cards: string[] })[];
  together: { name: string; steps: (Said & { h: string; pic?: string; move?: string; fig?: string })[] };
  physio: (Said & { h: string })[];
  mix: { a: string; b: string; t: string }[];
}
export const guides = json as unknown as Record<string, GuideText>;
