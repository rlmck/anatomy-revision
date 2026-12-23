import { useRef, useState } from "preact/hooks";
import { boneOf } from "../atlas/anatomy";
import { landmarkById } from "../atlas/structures";
import { Cross } from "../icons";
import { names, SCENES, targetOf, targetsIn, THIN } from "../label";
import { Painted, type PaintedApi } from "../Painted";
import { pictures } from "../Plate";

/** The keys for choosing a spot by its number, shared between the picture and the screen it's on. */
export function useSpots(scene: string, pick: (id: string) => void) {
  const [numbers, setNumbers] = useState(false);
  const [touched, setTouched] = useState<[number, number] | null>(null);
  // The numbers run down the picture, so their order says nothing.
  const spots = targetsIn(scene).sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]).filter((t) => !landmarkById.has(t.id) && !THIN.has(t.id));
  const number = (i: number) => () => {
    if (!numbers) return setNumbers(true);
    setTouched(spots[i]!.at);
    pick(spots[i]!.id);
  };
  const keys: Record<string, () => void> = { n: () => setNumbers(!numbers), ...Object.fromEntries(spots.slice(0, 9).map((_, i) => [String(i + 1), number(i)])) };
  return { numbers, setNumbers, touched, setTouched, spots, number, keys };
}
export type Spots = ReturnType<typeof useSpots>;

/** The numbered way in, for anyone who can't tap the picture itself. */
export const NumbersButton = ({ spots: { numbers, setNumbers } }: { spots: Spots }) => (
  <button type="button" class="text" aria-pressed={numbers} onClick={() => setNumbers(!numbers)}>
    {numbers ? "Hide the numbers" : "Choose by number instead"}
    <kbd>N</kbd>
  </button>
);

/** A picture with one part to name or to find. Once answered, that part keeps its colour and the rest fades back. */
export function Spot({ scene, id, tap, picked, right, spots, pick }: { scene: string; id: string; tap: boolean; picked: string | undefined; right: boolean; spots: Spots; pick: (id: string) => void }) {
  const paint = useRef<PaintedApi>(null);
  const box = useRef<HTMLDivElement>(null);
  const pic = pictures[scene]!;
  const [x, y] = targetOf(id, scene)!.at;
  // The line leaves the picture on the emptier side, away from the middle of the body.
  const side = x < 0.5 ? "left" : "right";
  const bone = landmarkById.has(id) ? boneOf(id)?.id : undefined;
  const isIt = (part: string) => names(id, part) || part === bone;
  const { numbers, touched, setTouched, number } = spots;
  const press = (e: MouseEvent) => {
    if (!tap || picked || (e.target as HTMLElement).closest("button")) return;
    const r = box.current!.getBoundingClientRect();
    const at: [number, number] = [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height];
    const part = paint.current?.at(...at);
    if (!part) return;
    setTouched(at);
    pick(part);
  };
  return (
    <div class="canvas" ref={box} onClick={press} style={{ aspectRatio: `${pic.w} / ${pic.h}` }}>
      <Painted
        id={scene}
        api={paint}
        label={`${SCENES[scene]!.view}.${tap ? "" : " A pointer marks one part."}`}
        weight={(part) => (!picked ? 1 : isIt(part) ? 1 : picked === part || (!tap && names(picked, part)) ? 0.55 : 0)}
        slow={420}
      />
      {(!tap || picked) && (
        <svg class="pointer" viewBox={`0 0 ${pic.w} ${pic.h}`} aria-hidden="true">
          <polyline pathLength="1" points={`${side === "left" ? 8 : pic.w - 8},${y * pic.h} ${x * pic.w},${y * pic.h}`} />
          <circle class="ring" cx={x * pic.w} cy={y * pic.h} r="17" />
          <circle cx={x * pic.w} cy={y * pic.h} r="6.5" />
        </svg>
      )}
      {tap && picked && !right && touched && (
        <span class="missed-tap" style={{ left: `${touched[0] * 100}%`, top: `${touched[1] * 100}%` }}>
          <Cross />
        </span>
      )}
      {tap && numbers && !picked && spots.spots.map((s, i) => (
        <button key={s.id} type="button" class="number" style={{ left: `clamp(33.5px, ${s.at[0] * 100}%, 100% - 33.5px)`, top: `${s.at[1] * 100}%` }} onClick={number(i)} aria-label={`Spot ${i + 1}`}>
          {i + 1}
        </button>
      ))}
    </div>
  );
}
