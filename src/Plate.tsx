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
  /** What it shows, in words, if it's a drawing (tools/draw) and not a picture of the 3D body. */
  drawn?: string;
  /** A second picture whose shades say which of `ids` is at each point, counting from 1. */
  map?: string;
  ids?: string[];
  /** For a card on the 3D body, which part of the body it is in words, and where that is on a small figure turned the same way (`figure-` and `az`), as shares of its width and height. */
  from?: { say: string; az: number; at: [x: number, y: number]; r: number };
  /** Where a pointer can go for each structure in view. */
  targets?: Record<string, [x: number, y: number]>;
}
export const pictures = data as unknown as Record<string, Picture>;
export const plateUrl = (f: string) => `${import.meta.env.BASE_URL}plates/${f}`;

/** What a card's picture shows, for a screen reader. It names the card, so it's only for once the answer is known. */
export const shows = (card: { id: string; term: string }) => (pictures[card.id]?.drawn ? `${card.term}. ${pictures[card.id]!.drawn}` : `${card.term}, picked out on the body`);

/** A picture of the 3D body, or a drawing, made beforehand by tools/atlas/plates.mjs or tools/draw/draw.mjs, so it costs nothing to show. */
export function Plate({ id, alt, class: name = "", eager, grow, give }: { id: string; alt: string; class?: string; eager?: boolean; grow?: boolean; give?: number }) {
  const p = pictures[id];
  if (!p) return null;
  return <img class={`pic ${p.whole ? "whole" : ""} ${name}`} src={plateUrl(p.f)} width={p.w} height={p.h} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" data-growable={grow ? "" : undefined} data-give={give} />;
}

/** The whole body, small, with a ring round what a picture shows. The caption beside it says the same in words. */
export function Whereabouts({ id }: { id: string }) {
  const from = pictures[id]?.from;
  if (!from) return null;
  const f = pictures[`figure-${from.az}`]!;
  // A ring round the smallest parts still has to be seen, and one round a whole limb shouldn't swallow the figure.
  const r = Math.min(0.2, Math.max(0.055, from.r * 0.95));
  return (
    <svg class="whereabouts" viewBox={`0 0 ${f.w} ${f.h}`} aria-hidden="true">
      <image href={plateUrl(f.f)} width={f.w} height={f.h} />
      <circle cx={from.at[0] * f.w} cy={from.at[1] * f.h} r={r * f.h} />
    </svg>
  );
}
