import type { Level } from "../progress";
import raw from "./organs.json";

export type OrganName = "brain" | "heart" | "lungs";
interface Art {
  box: string;
  paths: { d: string; k: string; m?: number[]; w?: number }[];
}
const art = raw as unknown as Record<OrganName, Art>;

/** Which card each part of the artwork stands for, and the colour it takes: nerve, artery, vein, muscle or lung. */
export const PARTS: Record<OrganName, Record<string, [card: string, colour: string]>> = {
  brain: {
    frontal: ["neuro:frontal-lobe", "nerve"],
    parietal: ["neuro:parietal-lobe", "nerve"],
    temporal: ["neuro:temporal-lobe", "nerve"],
    occipital: ["neuro:occipital-lobe", "nerve"],
    cerebellum: ["neuro:cerebellum", "nerve"],
    stem: ["neuro:brainstem", "nerve"],
  },
  heart: {
    // The artwork draws each pair of chambers as one shape, so the left one is the same shape cut along the septum.
    atria: ["cardio:right-atrium", "vein"],
    "atria-left": ["cardio:left-atrium", "artery"],
    ventricles: ["cardio:right-ventricle", "vein"],
    "ventricles-left": ["cardio:left-ventricle", "artery"],
    svc: ["cardio:superior-vena-cava", "vein"],
    ivc: ["cardio:inferior-vena-cava", "vein"],
    aorta: ["cardio:aorta", "artery"],
    pa: ["cardio:pulmonary-artery", "vein"],
    pv: ["cardio:pulmonary-vein", "artery"],
    wall: ["cardio:myocardium", "muscle"],
  },
  lungs: {
    trachea: ["cardio:trachea", "airway"],
    right: ["cardio:right-lung", "lung"],
    left: ["cardio:left-lung", "lung"],
    bronchi: ["cardio:bronchi", "airway"],
  },
};
const PLAIN: Record<string, string> = { ink: "var(--line)", shade: "var(--line-soft)", valve: "var(--bone)", arrow: "var(--paper)", line: "none" };
const LEFT_HEART = "M262 0V305L304 386 360 475V532H497V0Z";

export function Organ({ name, level }: { name: OrganName; level: (card: string) => Level }) {
  const parts = PARTS[name];
  const colour = (k: string) => {
    const part = parts[k];
    if (!part) return PLAIN[k] ?? "none";
    const [card, c] = part;
    return `var(--${c}${["-rest", "-met", ""][level(card)]})`;
  };
  return (
    <svg viewBox={art[name].box} class="organ" aria-hidden="true">
      {name === "heart" && (
        <clipPath id="left-heart">
          <path d={LEFT_HEART} />
        </clipPath>
      )}
      {art[name].paths.flatMap(({ d, k, m, w }, n) => {
        const shape = (kind: string, clip?: string) => (
          <path key={`${n}${kind}`} class="mu" d={d} transform={m && `matrix(${m.join(" ")})`} style={{ fill: colour(kind) }} stroke={w ? "var(--line)" : undefined} stroke-width={name === "heart" ? 2 : w} clip-path={clip} data-part={parts[kind] ? kind : undefined} />
        );
        // The cut is given in the picture's own coordinates, so it goes on a group outside the shape's transform.
        return parts[`${k}-left`] ? [shape(k), <g key={`${n}cut`} clip-path="url(#left-heart)">{shape(`${k}-left`)}</g>] : [shape(k)];
      })}
    </svg>
  );
}
