import data from "./plates.json";

export interface Picture {
  /** The file. Its name says nothing about what it shows, so it can't give an answer away. */
  f: string;
  w: number;
  h: number;
  /** Where the thing it's about is, as a share of the width and height. */
  at?: [x: number, y: number];
  /** All of it matters, so it's never cropped to fill a space. */
  whole?: boolean;
  /** A second picture whose shades say which of `ids` is at each point, counting from 1. */
  map?: string;
  ids?: string[];
  /** Where a pointer can go for each structure in view. */
  targets?: Record<string, [x: number, y: number]>;
}
export const pictures = data as unknown as Record<string, Picture>;
export const plateUrl = (f: string) => `${import.meta.env.BASE_URL}plates/${f}`;

/** A picture of the 3D body, taken beforehand by tools/atlas/plates.mjs, so it costs nothing to show. */
export function Plate({ id, alt, class: name = "", eager, grow, give }: { id: string; alt: string; class?: string; eager?: boolean; grow?: boolean; give?: number }) {
  const p = pictures[id];
  if (!p) return null;
  return <img class={`pic ${p.whole ? "whole" : ""} ${name}`} src={plateUrl(p.f)} width={p.w} height={p.h} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" data-growable={grow ? "" : undefined} data-give={give} />;
}
