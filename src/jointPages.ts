import json from "../content/joints.json";
import type { Fact } from "./conditions";

/** Something to know, and what's covered when its block is. */
export interface JointItem extends Fact {
  n: string;
  /** A point on it in the picture, as a share of the width and height. What the whole of it covers is worked out from there (tools/atlas/regions.ts). Without one, it isn't in the picture. */
  pin?: [x: number, y: number];
  card?: string;
}
export interface ListBlock {
  h?: string;
  pic?: string;
  /** Which way the picture faces. Always shown, so it can't name anything that's coloured. */
  view?: string;
  alt?: string;
  move?: string;
  label?: string;
  /** What to call to mind while it's covered. */
  prompt?: string;
  /** "all" leaves only the number or colour when it's covered, and "text" leaves the name as well. "none" is for advice, which always stays on show. */
  hide: "all" | "text" | "none";
  items: JointItem[];
}
export interface TableBlock {
  h?: string;
  cols: string[];
  rows: { h: string; c: string[]; src: string[]; card?: string }[];
}
export interface Chapter {
  tab: string;
  /** Beyond what the course asks for. These come last, and say so. */
  extra?: boolean;
  h: string;
  intro?: Fact;
  blocks: (ListBlock | TableBlock)[];
  note?: Fact;
}
export interface JointText {
  id: string;
  name: string;
  /** For the top of its page, where "Knee joint" and the like wouldn't do. */
  title?: string;
  /** What its link says is inside, where a topic has more than one. */
  about?: string;
  topic: string;
  place: string;
  pic: string;
  what: Fact;
  chapters: Chapter[];
}
const data = json as unknown as { sources: Record<string, { n: string; u: string }>; list: JointText[] };
/** Joints explained in full. The 3D view's own list of joints is in src/atlas/joints.ts. */
export const joints = data.list;
export const jointSources = data.sources;
export const jointById = new Map(joints.map((j) => [j.id, j]));
export const titleOf = (j: JointText) => j.title ?? `${j.name} joint`;
/** What each colour is called, for anyone who can't see it. They're `--part-1` and so on in style.css. */
export const COLOURS = ["Red", "Blue", "Yellow", "Green", "Purple", "Orange", "Turquoise", "Pink", "Lime", "Indigo", "Brown", "Grey"];
