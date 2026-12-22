import raw from "./body.json";

type Kind = "mu" | "te" | "bo" | "ln" | "sk" | "part" | "over";
type Matrix = number[] | null;
interface Art {
  shapes: Record<string, { d: string; t: Kind; g?: string; c?: string }>;
  inst: [string | number, "o" | "m", string, Matrix][];
  grads: Record<string, { x1: number; y1: number; x2: number; y2: number; t: Matrix; s: [string, number][] }>;
  clips: Record<string, { d: string; t?: Matrix }>;
}
const art = raw as unknown as Art;

export type View = "front" | "back";
export const WHOLE: Record<View, string> = { front: "8.9 11 186 337", back: "222.2 11 186 337" };

const matrix = (m: Matrix | undefined) => (m ? `matrix(${m.join(" ")})` : undefined);
const FLAT: Partial<Record<Kind, string>> = { te: "var(--tendon)", bo: "var(--bone)", sk: "var(--skin)" };

/** Gradients and clips, drawn once for the whole page. */
export const BodyDefs = () => (
  <svg width="0" height="0" class="defs" aria-hidden="true">
    <defs>
      {Object.entries(art.grads).map(([id, g]) => (
        <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} gradientTransform={matrix(g.t)}>
          {g.s.map(([at, a]) => (
            <stop key={at} offset={at} stop-color="var(--tendon)" stop-opacity={a} />
          ))}
        </linearGradient>
      ))}
      {Object.entries(art.clips).map(([id, c]) => (
        <clipPath key={id} id={id}>
          <path d={c.d} transform={matrix(c.t)} />
        </clipPath>
      ))}
    </defs>
  </svg>
);

interface Props {
  view: View;
  /** Shape numbers to fill as muscle. */
  fill: ReadonlySet<string>;
  /** Shape numbers to fill more lightly: met, but not learnt yet. */
  met?: ReadonlySet<string>;
  /** Fill only the shapes on one side of the picture. */
  side?: "o" | "m";
  viewBox?: string;
  class: string;
  label: string;
}

export function Body({ view, fill, met, side, viewBox = WHOLE[view], class: className, label }: Props) {
  return (
    <svg viewBox={viewBox} data-fig={view} class={className} role="img" aria-label={label}>
      {art.inst
        .filter((x) => x[2] === view[0])
        .map(([id, s, , m], n) => {
          const p = art.shapes[id]!;
          const on = fill.has(String(id)) && (!side || side === s);
          const line = p.t === "mu" || p.t === "ln" || p.t === "over" ? "var(--line)" : "var(--line-soft)";
          const clip = p.c && `url(#${p.c})`;
          const muscle = on ? "var(--muscle)" : met?.has(String(id)) ? "var(--muscle-met)" : "var(--rest)";
          if (p.t === "part") return <path key={n} class="mu" d={p.d} transform={matrix(m)} clip-path={clip} style={{ fill: muscle }} data-shape={id} />;
          if (p.t === "ln") return <path key={n} d={p.d} transform={matrix(m)} fill="none" stroke={line} />;
          if (p.t === "over") return <path key={n} d={p.d} transform={matrix(m)} fill={p.g ? `url(#${p.g})` : "none"} stroke={line} />;
          if (p.t === "mu" && p.g)
            return (
              <g key={n} transform={matrix(m)} clip-path={clip}>
                <path class="mu" d={p.d} style={{ fill: muscle }} data-shape={id} />
                <path d={p.d} fill={`url(#${p.g})`} stroke={line} />
              </g>
            );
          return <path key={n} class={p.t === "mu" ? "mu" : undefined} d={p.d} transform={matrix(m)} clip-path={clip} style={{ fill: FLAT[p.t] ?? muscle }} stroke={line} data-shape={p.t === "mu" ? id : undefined} />;
        })}
    </svg>
  );
}
