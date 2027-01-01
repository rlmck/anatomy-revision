import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { boneOf, partsOf } from "../atlas/anatomy";
import { landmarkById, structureById } from "../atlas/structures";
import type { View, Viewer } from "../atlas/viewer";
import { useKeys } from "../hooks";
import { Bulb, Cross, Turn, Undo } from "../icons";
import { names, SCENES, seenFrom, targetOf, targetsIn, THIN } from "../label";
import { claim } from "../live";
import { hasAsked, keepAtlas, stored } from "../offline";
import { Painted, type PaintedApi, type Shade } from "../Painted";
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

/** Places on a bone that take up a large share of it, and how far each reaches on a still picture, as a share of its width. */
const WIDE: Record<string, number> = { "msk:ilium": 0.13, "msk:ischium": 0.1, "msk:pubis": 0.1, "msk:acetabulum": 0.09 };
/** Whether a part is only a few centimetres across, or is a small place on a bone. */
const isSmall = (id: string) => (landmarkById.has(id) ? !WIDE[id] : (structureById.get(id)?.at.body?.[3] ?? 1) < 0.02);
/** How much nearer a part to be named is shown, so it's in the middle and easy to make out. */
const NEARER = 1.45;
/** The middle of the piece of the still picture to show: as close to the part as it can be without running off the edge. */
const crop = ([x, y]: readonly [number, number]) => [x, y].map((v) => Math.max(0.5 / NEARER, Math.min(1 - 0.5 / NEARER, v))) as [number, number];

type P3 = [number, number, number];
/** What's drawn for a part: itself, everything in its group, or the bone it's on. */
const bodies = (part: string) => new Set(landmarkById.has(part) ? [boneOf(part)!.id] : [part, ...partsOf(part).map((p) => p.id)]);
interface Live {
  v: Viewer;
  /** Where the question starts from, which the button goes back to. */
  home: View;
  target: P3 | null;
  numbers: (P3 | null)[];
  missed: P3 | null;
  /** The whole picture, further back than a part to be named is shown. */
  all: View;
  near: View;
}

/**
 * A picture with one part to name or to find. It starts as a still, and becomes the 3D body in the same place, which can
 * be turned and zoomed. A part to be named is brought to the middle. One to be found isn't, because that would show where
 * it is. Once answered, the part is shaded green, a wrong one that was chosen is shaded red, and the rest fades back.
 */
export function Spot({ scene, id, tap, picked, right, spots, pick, onFacing, hint }: { scene: string; id: string; tap: boolean; picked: string | undefined; right: boolean; spots: Spots; pick: (id: string) => void; onFacing?: (words: string | null) => void; hint?: { on: boolean; give: () => void } }) {
  const paint = useRef<PaintedApi>(null);
  const box = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGSVGElement>(null);
  const live = useRef<Live | null>(null);
  const [solid, setSolid] = useState(false);
  const [moved, setMoved] = useState(false);
  const [everMoved, setEverMoved] = useState(false);
  const pic = pictures[scene]!;
  const at = targetOf(id, scene)!.at;
  const [x, y] = at;
  // The line leaves the picture on the emptier side, away from the middle of the body.
  const side = x < 0.5 ? "left" : "right";
  const bone = landmarkById.has(id) ? boneOf(id)?.id : undefined;
  const wrong = picked && !right ? picked : undefined;
  /** Where a wrong name points, if it belongs to something in the picture. */
  const missedAt = !tap && wrong ? (targetOf(wrong, scene)?.at ?? null) : null;
  /** A part to be named is seen close to. Once it has been, the picture is seen from further back, to show where on the body it is. The smallest would be lost under their own pointer, so after a right answer those stay close. */
  const back = !tap && !!picked && (!!wrong || !isSmall(id));
  const isIt = (part: string) => names(id, part) || part === bone;
  const { numbers, touched, setTouched, number } = spots;
  const press = (e: MouseEvent) => {
    if (!tap || picked || live.current || (e.target as HTMLElement).closest("button")) return;
    const r = box.current!.getBoundingClientRect();
    const where: [number, number] = [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height];
    const part = paint.current?.at(...where);
    if (!part) return;
    setTouched(where);
    pick(part);
  };

  /** Everything drawn over the body follows it round. */
  const follow = () => {
    const l = live.current;
    const el = ink.current;
    if (!l || !host.current) return;
    const w = host.current.clientWidth;
    if (el && l.target) {
      const [px, py] = l.v.project(l.target);
      el.setAttribute("viewBox", `0 0 ${w} ${w}`);
      el.querySelector("polyline")!.setAttribute("points", `${(Math.abs(px / w - 0.5) < 0.1 ? side === "left" : px < w / 2) ? 6 : w - 6},${py} ${px},${py}`);
      for (const c of el.querySelectorAll("circle")) {
        c.setAttribute("cx", String(px));
        c.setAttribute("cy", String(py));
      }
    }
    /** `edge` is how far in from the sides it stays while its part is in view, as on the still. */
    const put = (e: HTMLElement | null | undefined, p: P3 | null | undefined, edge = 0) => {
      if (!e || !p) return;
      const [px, py] = l.v.project(p);
      e.style.left = `${Math.max(edge, Math.min(w - edge, px))}px`;
      e.style.top = `${py}px`;
      e.hidden = px < 0 || py < 0 || px > w || py > w;
    };
    host.current.querySelectorAll<HTMLElement>(".number").forEach((e, i) => put(e, l.numbers[i], 33.5));
    // Chosen by its number, or before the 3D was ready.
    put(host.current.querySelector<HTMLElement>(".missed-tap"), l.missed ?? l.numbers[spots.spots.findIndex((s) => s.id === picked)]);
  };
  /** Whether what's drawn where a part's pointer is really is that part. One drawing answers for all of them, because each one takes a slow phone a while. */
  const looking = async (l: Live) => {
    const { near } = await l.v.spotsSoon(320);
    return (part: string, p: P3 | null | undefined) => {
      if (!p) return false;
      const [px, py] = l.v.project(p);
      return [...bodies(part)].some((b) => near(px, py, structureById.get(b)));
    };
  };
  /** Once it's still: a pointer to something now on the far side is drawn faint, and so is a number. */
  const settle = async () => {
    const l = live.current;
    if (!l || !host.current) return;
    follow();
    const [a, b] = [l.v.where, l.home];
    // The same direction can be 180 or -180.
    const now = Math.abs(((((a.az - b.az) % 360) + 540) % 360) - 180) + Math.abs(a.el - b.el) > 2 || Math.abs(a.r / b.r - 1) > 0.03 || a.at.some((v, k) => Math.abs(v - b.at[k]!) > b.r * 0.05);
    setMoved(now);
    const [from, el] = [l.all.az, l.all.el];
    const turned = Math.abs(((((a.az - from) % 360) + 540) % 360) - 180) > 22.5 || Math.abs(a.el - el) > 30;
    latest.current.onFacing?.(turned ? seenFrom(scene, a.az, a.el) : null);
    if (now) setEverMoved(true);
    const marked = [...host.current.querySelectorAll<HTMLElement>(".number")];
    if (!marked.length && !ink.current) return;
    const sees = await looking(l);
    if (live.current !== l || !l.v.still) return;
    ink.current?.classList.toggle("behind", !sees(id, l.target));
    marked.forEach((e, i) => e.classList.toggle("behind", !sees(spots.spots[i]!.id, l.numbers[i])));
  };
  const latest = useRef({ follow, settle, pick, picked, tap, setTouched, onFacing });
  latest.current = { follow, settle, pick, picked, tap, setTouched, onFacing };

  const stop = useRef(() => {
    const l = live.current;
    live.current = null;
    if (!l) return;
    l.v.onRest = l.v.onMove = () => {};
    l.v.onTap = () => {};
    l.v.halve(false);
    l.v.paint(null);
    l.v.canvas.remove();
    onGone.current();
  }).current;
  const onGone = useRef(() => {});
  onGone.current = () => host.current && setSolid(false);

  useEffect(() => {
    let here = true;
    const start = async () => {
      // With no signal, or a phone set to save data, the still picture stays unless the body is already on the device.
      const cheap = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
      if ((cheap || !navigator.onLine) && !(await stored("body"))) return;
      const [{ onLost, takeViewer }, { LABELS }] = await Promise.all([import("../atlas/stage"), import("../atlas/labels")]);
      if (!here || !host.current) return;
      claim(stop);
      const v = takeViewer(host.current);
      if (!v) return;
      const fit = () => host.current && v.resize(host.current.clientWidth, host.current.clientHeight, { top: 0, right: 0, bottom: 0, left: 0 });
      try {
        await v.load("body");
      } catch {
        return v.canvas.remove(); // no signal, so the still picture stays
      }
      if (!here || !host.current || v.canvas.parentElement !== host.current) return;
      const { view, look, halve } = LABELS[scene]!;
      v.inPage = false;
      v.onPlay = () => {};
      v.play([], null);
      v.both(false);
      v.mark([]);
      v.paint(null);
      v.halve(halve, true);
      v.setLook(look, true);
      fit();
      v.fly(view, 0);
      const w = host.current.clientWidth;
      const find = (part: string, [px, py]: readonly [number, number]): P3 | null => v.under3(bodies(part), px * w, py * w) ?? landmarkById.get(part)?.at ?? null;
      const target = find(id, at);
      const l: Live = { v, home: view, target, numbers: spots.spots.map((s) => find(s.id, s.at)), missed: null, all: view, near: view };
      if (!tap && target) {
        const [cx, cy] = crop(at);
        const from = v.under(cx * w, cy * w);
        v.fly({ ...view, r: view.r / NEARER, at: [from.x, from.y, from.z] }, 0);
        l.home = l.near = { ...view, r: view.r / NEARER, at: target };
        v.fly(l.home, 650);
      }
      live.current = l;
      v.onMove = () => latest.current.follow();
      v.onRest = () => void latest.current.settle();
      v.onTap = (px, py) => {
        const now = latest.current;
        if (!now.tap || now.picked) return;
        const s = v.pick(px, py, 10);
        if (!s) return;
        l.missed = v.under3(new Set([s.id]), px, py) ?? s.at.body!.slice(0, 3) as P3;
        now.setTouched([px / w, py / w]);
        now.pick(s.id);
      };
      onLost(() => stop());
      setMoved(false);
      setSolid(true);
      v.wake();
      if (hasAsked()) void keepAtlas();
    };
    void start().catch((e) => console.warn("The still picture will do", e));
    return () => void (here = false);
  }, [scene, id, tap]);
  useEffect(() => {
    const watch = new ResizeObserver(() => {
      const [l, h] = [live.current, host.current];
      if (l && h && l.v.resize(h.clientWidth, h.clientHeight, { top: 0, right: 0, bottom: 0, left: 0 })) l.v.drawNow();
    });
    watch.observe(host.current!);
    return () => {
      watch.disconnect();
      stop();
    };
  }, []);

  // Once answered, the parts take their colours. If it has been turned out of sight, the body turns back to show it.
  useEffect(() => {
    const l = live.current;
    if (!l || !solid) return;
    // Next can come before the files do, and then this picture is no longer on screen.
    let here = true;
    void Promise.all([import("../atlas/labels"), import("../atlas/shades")]).then(([{ LABELS }, { shadeAnswer }]) => {
      if (!here || live.current !== l || !host.current) return;
      const plain = LABELS[scene]!.look;
      l.v.setLook((s, role, pack) => {
        const as = plain(s, role, pack);
        if (!picked || !as.solid) return as;
        return { solid: 1, faint: isIt(s.id) || (wrong && bodies(wrong).has(s.id)) ? 0 : 0.86 };
      });
      l.v.paint(picked ? shadeAnswer(id, wrong) : null);
      if (back && wrong) {
        const w = host.current.clientWidth;
        // Worked out in the picture as it was taken, which is where the pointers were chosen.
        l.home = l.all;
        l.v.fly(l.all, 700);
        if (missedAt) l.missed = l.v.under3(bodies(wrong), missedAt[0] * w, missedAt[1] * w) ?? landmarkById.get(wrong)?.at ?? null;
      } else if (!picked) {
        // An answer taken back.
        l.missed = null;
        if (l.home !== l.near) l.v.fly((l.home = l.near), 700);
      } else {
        if (back) l.home = l.all;
        void looking(l).then((sees) => {
          if (!here || live.current !== l) return;
          // Whichever way it had been turned, it stays that way if the part can be seen.
          if (!sees(id, l.target)) l.v.fly(l.home, 700);
          else if (back) l.v.fly({ ...l.v.where, at: l.all.at, r: l.all.r }, 700);
        });
      }
    });
    follow();
    return () => void (here = false);
  }, [picked, solid, scene, id]);
  // A hint lights the part up and lets it fade. If it has been turned out of sight, the body turns back to show it.
  const lit = !!hint?.on && !picked;
  useEffect(() => {
    const l = live.current;
    if (!l || !solid || !lit) return;
    let here = true;
    let out: (() => void) | undefined;
    void Promise.all([import("../atlas/shades"), import("../atlas/labels")]).then(([{ shadeHint }]) => {
      if (!here || live.current !== l) return;
      const paints = shadeHint(id);
      l.v.paint(paints.lit);
      out = () => live.current === l && !latest.current.picked && l.v.paint(paints.out);
      void looking(l).then((sees) => here && live.current === l && !sees(id, l.target) && l.v.fly(l.home, 500));
    });
    return () => {
      here = false;
      out?.();
    };
  }, [lit, solid, scene, id]);
  useLayoutEffect(() => {
    if (live.current) void settle();
  }, [numbers, picked, solid]);

  const turn = (az: number, el = 0) => () => live.current?.v.turn(az, el);
  useKeys({ ArrowLeft: turn(20), ArrowRight: turn(-20), ArrowUp: turn(0, 12), ArrowDown: turn(0, -12) });

  /** The same shades on the still picture. A place on a bone is a round patch there, because the still doesn't know its outline. */
  const shadeOf = (part: string, as: Shade["as"]): Shade => ({ as, on: [...bodies(part)], ...(landmarkById.has(part) && { round: targetOf(part, scene)?.at ?? null, r: WIDE[part] ?? 0.06 }) });
  const wrongAt = tap ? wrong && touched : missedAt;
  const dots = (
    <>
      {wrongAt && (
        <span class="missed-tap" style={{ left: `${wrongAt[0] * 100}%`, top: `${wrongAt[1] * 100}%` }}>
          <Cross />
        </span>
      )}
      {tap && numbers && !picked && spots.spots.map((s, i) => (
        <button key={s.id} type="button" class="number" style={{ left: `clamp(33.5px, ${s.at[0] * 100}%, 100% - 33.5px)`, top: `${s.at[1] * 100}%` }} onClick={number(i)} aria-label={`Spot ${i + 1}`}>
          {i + 1}
        </button>
      ))}
    </>
  );
  const [cx, cy] = crop(at);
  return (
    <div class={`canvas ${solid ? "solid" : ""}`} ref={box} data-give={back ? 140 : 90} onClick={press} style={{ aspectRatio: `${pic.w} / ${pic.h}` }}>
      <div class="frame">
        <div class="flat" style={tap || back ? {} : { transform: `scale(${NEARER}) translate(${(0.5 - cx) * 100}%, ${(0.5 - cy) * 100}%)` }}>
          <Painted
            id={scene}
            api={paint}
            label={`${SCENES[scene]!.view}.${tap ? "" : " A pointer marks one part."}`}
            weight={(part) => (!picked || isIt(part) || (wrong && bodies(wrong).has(part)) ? 1 : 0)}
            shades={picked ? [shadeOf(id, "right"), ...(wrong ? [shadeOf(wrong, "wrong")] : [])] : lit ? [shadeOf(id, "hint")] : []}
            slow={420}
          />
          {!solid && (!tap || picked) && (
            <svg class="pointer" viewBox={`0 0 ${pic.w} ${pic.h}`} aria-hidden="true">
              <polyline pathLength="1" points={`${side === "left" ? 8 : pic.w - 8},${y * pic.h} ${x * pic.w},${y * pic.h}`} />
              <circle class="ring" cx={x * pic.w} cy={y * pic.h} r="17" />
              <circle cx={x * pic.w} cy={y * pic.h} r="6.5" />
            </svg>
          )}
          {!solid && dots}
        </div>
      </div>
      <div class="body3d" ref={host}>
        {solid && (!tap || picked) && (
          <svg class="pointer" ref={ink} aria-hidden="true">
            <polyline pathLength="1" />
            <circle class="ring" r="12" />
            <circle r="4.6" />
          </svg>
        )}
        {solid && dots}
      </div>
      {hint && !picked && (
        <button type="button" class={`round bulb ${lit ? "lit" : ""}`} onClick={hint.give} aria-label="Hint: light up the part for two seconds" title="Hint (H)">
          <Bulb />
        </button>
      )}
      {solid && (
        <div class="turns">
          {!everMoved && !picked && <span class="hint">Drag to turn</span>}
          {moved && (
            <button type="button" class="round" onClick={() => live.current?.v.fly(live.current.home, 600)} aria-label="Put it back" title="Put it back">
              <Undo />
            </button>
          )}
          <button type="button" class="round" onClick={() => live.current?.v.fly({ ...live.current.v.where, az: live.current.v.where.az + 180 }, 900)} aria-label="Turn round to the other side" title="Turn round">
            <Turn />
          </button>
        </div>
      )}
    </div>
  );
}
