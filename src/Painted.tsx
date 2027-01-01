import { useEffect, useImperativeHandle, useRef } from "preact/hooks";
import type { Ref } from "preact";
import { reduced } from "./motion";
import { pictures, plateUrl } from "./Plate";

interface Layers {
  w: number;
  h: number;
  rgba: Uint8ClampedArray;
  /** Which structure is at each point: 0 for none, otherwise its place in the picture's ids, plus one. */
  part: Uint8Array;
}
const ready = new Map<string, Promise<Layers>>();

const image = (url: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => fail(new Error(url));
    i.src = url;
  });

/** Reads a picture and its map of what's where. Kept, because the same ones come round again. */
function layers(id: string): Promise<Layers> {
  let going = ready.get(id);
  if (!going) {
    const p = pictures[id]!;
    going = Promise.all([image(plateUrl(p.f)), image(plateUrl(p.map!))]).then(([pic, map]) => {
      const [w, h] = [map.naturalWidth, map.naturalHeight];
      const scratch = document.createElement("canvas"); // not OffscreenCanvas, which older Safaris lack
      [scratch.width, scratch.height] = [w, h];
      const c = scratch.getContext("2d", { willReadFrequently: true })!;
      const read = (i: HTMLImageElement) => {
        c.clearRect(0, 0, w, h);
        c.drawImage(i, 0, 0, w, h);
        return c.getImageData(0, 0, w, h).data;
      };
      const rgba = read(pic);
      const shades = read(map);
      const part = new Uint8Array(w * h);
      for (let i = 0; i < part.length; i++) {
        part[i] = shades[i * 4]!;
        // The soft edge of the figure belongs to whatever it's the edge of.
        if (!part[i] && rgba[i * 4 + 3]! > 8) part[i] = part[i - 1] || shades[(i + 1) * 4] || part[i - w] || shades[(i + w) * 4] || 0;
      }
      return { w, h, rgba, part };
    });
    going.catch(() => ready.delete(id));
    ready.set(id, going);
  }
  return going;
}

interface Ink {
  rgb: number;
  on: Set<number>;
  round?: readonly [x: number, y: number] | null;
  r: number;
}

export interface PaintedApi {
  /** The structure at a point given as a share of the width and height, or the nearest one a finger's width away. */
  at(x: number, y: number): string | null;
}

/** Structures to colour over, once a question is answered or for a hint. */
export interface Shade {
  as: "right" | "wrong" | "hint";
  on: readonly string[];
  /** Only this near a point on them, in shares of the width and height, for a place on a bone. With no point it isn't in the picture. */
  round?: readonly [x: number, y: number] | null;
  r?: number;
}
/** How much of a structure's own colour the shade covers. */
const COVER = 0.85;

/**
 * A picture in which each structure can be in full colour or pushed back. `weight` says how much colour each one has,
 * from 0 to 1. A change spreads out from the middle of the structure, like ink into paper.
 */
export function Painted({ id, weight, from, label, class: name = "", api, slow = 700, delay = 0, shades = [] }: { id: string; weight: (part: string) => number; from?: (part: string) => number; label: string; class?: string; api?: Ref<PaintedApi>; slow?: number; delay?: number; shades?: readonly Shade[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const p = pictures[id]!;
  const ids = p.ids!;
  const got = useRef<Layers | null>(null);
  const shaded = useRef("");
  const laid = useRef<Ink[]>([]);
  const shadeKey = JSON.stringify(shades);
  const shown = useRef<Float32Array | null>(null);
  const want = Float32Array.from([0, ...ids.map(weight)]);
  const start = from && Float32Array.from([0, ...ids.map(from)]);

  useImperativeHandle(api ?? null, () => ({
    at(x, y) {
      const l = got.current;
      if (!l) return null;
      const [cx, cy] = [Math.round(x * l.w), Math.round(y * l.h)];
      const reach = Math.round(l.w * 0.028);
      let best = 0;
      let near = Infinity;
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          const [px, py] = [cx + dx, cy + dy];
          const d = dx * dx + dy * dy;
          if (d >= near || px < 0 || py < 0 || px >= l.w || py >= l.h) continue;
          const n = l.part[py * l.w + px]!;
          if (n) [best, near] = [n, d];
        }
      return best ? ids[best - 1]! : null;
    },
  }));

  useEffect(() => {
    let frame = 0;
    let here = true;
    void layers(id).then((l) => {
      if (!here || !canvas.current) return;
      got.current = l;
      const c = canvas.current;
      if (c.width !== l.w) [c.width, c.height] = [l.w, l.h];
      const ctx = c.getContext("2d")!;
      const out = new ImageData(l.w, l.h);
      const old = shown.current ?? start ?? want;
      const css = getComputedStyle(c);
      const inks: Ink[] = shades.filter((s) => s.round !== null).map((s) => ({ rgb: parseInt(css.getPropertyValue(`--shade-${s.as}`).trim().slice(1), 16), on: new Set(s.on.map((x) => ids.indexOf(x) + 1).filter(Boolean)), round: s.round, r: (s.r ?? 0) * l.w }));
      const fresh = shaded.current !== shadeKey;
      shaded.current = shadeKey;
      /** Shades that have been taken off with none in their place, as when a hint ends. They fade away. */
      const leaving = fresh && !inks.length ? laid.current : [];
      laid.current = inks;
      /** Lays the shades over what's been painted, keeping its light and dark. */
      const lay = (strength: number) => {
        const { rgba, part, w } = l;
        const d = out.data;
        for (const { rgb, on, round, r } of leaving.length ? leaving : inks) {
          const ink = [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
          for (let i = 0, k = 0; i < part.length; i++, k += 4) {
            if (!on.has(part[i]!)) continue;
            // The edge of a patch is soft over a few dots.
            const a = COVER * strength * (round ? Math.max(0, Math.min(1, (r - Math.hypot((i % w) - round[0] * w, Math.floor(i / w) - round[1] * l.h)) / 5)) : 1);
            if (!a) continue;
            const light = 0.5 + (rgba[k]! * 0.3 + rgba[k + 1]! * 0.55 + rgba[k + 2]! * 0.15) / 460;
            for (let j = 0; j < 3; j++) d[k + j] = d[k + j]! * (1 - a) + ink[j]! * light * a;
          }
        }
      };
      const changing = (fresh && inks.length + leaving.length > 0) || want.some((v, i) => Math.abs(v - old[i]!) > 0.01);

      // Where each changing structure's colour starts from, and how far it has to go.
      const mid = ids.concat("").map(() => [0, 0, 0, 1]);
      if (changing) {
        for (let y = 0; y < l.h; y += 3) for (let x = 0; x < l.w; x += 3) {
          const m = mid[l.part[y * l.w + x]!]!;
          m[0]! += x;
          m[1]! += y;
          m[2]!++;
        }
        for (const m of mid) if (m[2]) [m[0], m[1]] = [m[0]! / m[2]!, m[1]! / m[2]!];
        for (let y = 0; y < l.h; y += 3) for (let x = 0; x < l.w; x += 3) {
          const m = mid[l.part[y * l.w + x]!]!;
          m[3] = Math.max(m[3]!, Math.hypot(x - m[0]!, y - m[1]!));
        }
      }
      const paint = (t: number) => {
        const { rgba, part, w } = l;
        const d = out.data;
        for (let i = 0, k = 0; i < part.length; i++, k += 4) {
          const a = rgba[k + 3]!;
          if (!a) continue;
          const n = part[i]!;
          let v = want[n]!;
          if (t < 1 && v !== old[n]) {
            const m = mid[n]!;
            const far = Math.hypot((i % w) - m[0]!, Math.floor(i / w) - m[1]!) / m[3]!;
            const e = Math.max(0, Math.min(1, (t * 1.35 - far) / 0.35));
            v = old[n]! + (v - old[n]!) * e;
          }
          if (v >= 0.995) {
            d[k] = rgba[k]!;
            d[k + 1] = rgba[k + 1]!;
            d[k + 2] = rgba[k + 2]!;
            d[k + 3] = a;
            continue;
          }
          const back = 1 - v;
          const grey = (rgba[k]! * 0.3 + rgba[k + 1]! * 0.55 + rgba[k + 2]! * 0.15) * 0.5 * back;
          const own = 1 - 0.5 * back;
          d[k] = rgba[k]! * own + grey;
          d[k + 1] = rgba[k + 1]! * own + grey;
          d[k + 2] = rgba[k + 2]! * own + grey;
          d[k + 3] = a * (1 - 0.66 * back);
        }
        lay(leaving.length ? 1 - t : fresh ? t : 1);
        ctx.putImageData(out, 0, 0);
      };
      const finish = () => {
        shown.current = want;
        paint(1);
      };
      // Shown from its first moment, or the colour would spread unseen.
      c.dataset.painted = "";
      if (!changing || reduced()) return finish();
      paint(0);
      const begin = performance.now() + (shown.current ? 0 : delay);
      const step = (now: number) => {
        const t = (now - begin) / slow;
        if (t >= 1) return finish();
        if (t > 0) paint(1 - (1 - t) ** 2);
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, console.warn);
    return () => {
      here = false;
      cancelAnimationFrame(frame);
      // If it was cut short, the next change starts from where this one was going.
      shown.current &&= want;
    };
  }, [id, want.join(), shadeKey]);

  return <canvas ref={canvas} class={`painted ${name}`} width={p.w} height={p.h} role="img" aria-label={label} />;
}
