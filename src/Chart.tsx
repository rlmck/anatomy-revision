import { useEffect, useRef } from "preact/hooks";
import { reduced } from "./motion";
import { pictures, Plate, plateUrl } from "./Plate";

export const partColour = (i: number) => `var(--part-${i + 1})`;

interface Places {
  w: number;
  h: number;
  /** Which part is at each dot: 0 for none, otherwise its place in the list, counting from 1. */
  at: Uint8Array;
}
const ready = new Map<string, Promise<Places>>();
/** Reads the map of what's where. Kept, because going back and forth between chapters asks for the same ones. */
function places(id: string): Promise<Places> {
  let going = ready.get(id);
  if (!going) {
    going = new Promise<Places>((done, fail) => {
      const img = new Image();
      img.onerror = () => fail(new Error(id));
      img.onload = () => {
        const [w, h] = [img.naturalWidth, img.naturalHeight];
        const scratch = document.createElement("canvas"); // not OffscreenCanvas, which older Safaris lack
        [scratch.width, scratch.height] = [w, h];
        const c = scratch.getContext("2d", { willReadFrequently: true })!;
        c.drawImage(img, 0, 0);
        const shades = c.getImageData(0, 0, w, h).data;
        done({ w, h, at: Uint8Array.from({ length: w * h }, (_, i) => shades[i * 4]!) });
      };
      img.src = plateUrl(pictures[id]!.map!);
    });
    going.catch(() => ready.delete(id));
    ready.set(id, going);
  }
  return going;
}

/** How much of its colour a part keeps while another is picked out. */
const FAINT = 0.13;
const FADE_MS = 220;
/** How far from a part a tap can land, in pixels on screen. Some nerves and ligaments are thinner than a fingertip. */
const REACH = 24;

/** A pale picture with each part of a list in a colour of its own, over the whole of what it covers. Picking one leaves only that one bright. */
export function Chart({ id, alt, count, picked, onPick }: { id: string; alt: string; count: number; picked: number; onPick: (i: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const got = useRef<Places | null>(null);
  /** How strong each colour is now, so that a change starts from there. */
  const now = useRef(new Float32Array(count + 1));
  const p = pictures[id]!;

  useEffect(() => {
    let frame = 0;
    let here = true;
    void places(id).then((m) => {
      const c = canvas.current;
      if (!here || !c) return;
      got.current = m;
      if (c.width !== m.w) [c.width, c.height] = [m.w, m.h];
      const ctx = c.getContext("2d")!;
      const css = getComputedStyle(c);
      const rgb = Array.from({ length: count }, (_, i) => parseInt(css.getPropertyValue(`--part-${i + 1}`).trim().slice(1), 16));
      const img = ctx.createImageData(m.w, m.h);
      const dots = new Uint32Array(img.data.buffer);
      const from = now.current.slice();
      const to = from.map((_, i) => (i && (picked < 0 || picked === i - 1) ? 1 : i && FAINT));
      const paint = (t: number) => {
        now.current = from.map((v, i) => v + (to[i]! - v) * t);
        // One number for each dot: alpha, blue, green, red.
        const ink = Uint32Array.from(now.current, (v, i) => {
          const x = i ? rgb[i - 1]! : 0;
          return ((Math.round(v * 255) << 24) | ((x & 255) << 16) | (x & 0xff00) | (x >> 16)) >>> 0;
        });
        for (let i = 0; i < dots.length; i++) dots[i] = ink[m.at[i]!] ?? 0;
        ctx.putImageData(img, 0, 0);
      };
      const start = performance.now();
      const step = (at: number) => {
        const t = reduced() ? 1 : Math.min(1, Math.max(0, (at - start) / FADE_MS));
        paint(t * (2 - t));
        if (t < 1) frame = requestAnimationFrame(step);
        else c.dataset.ready = String(picked);
      };
      step(start);
    }, () => {});
    return () => {
      here = false;
      cancelAnimationFrame(frame);
    };
  }, [id, count, picked]);

  const tap = (e: MouseEvent) => {
    const m = got.current;
    if (!m) return;
    const box = canvas.current!.getBoundingClientRect();
    const k = m.w / box.width;
    const [cx, cy] = [(e.clientX - box.x) * k, (e.clientY - box.y) * k];
    const far = Math.ceil(REACH * k);
    let best = 0;
    let near = far * far;
    for (let y = Math.max(0, Math.ceil(cy - far)); y < Math.min(m.h, cy + far); y++)
      for (let x = Math.max(0, Math.ceil(cx - far)); x < Math.min(m.w, cx + far); x++) {
        const n = m.at[y * m.w + x]!;
        const d = (x - cx) ** 2 + (y - cy) ** 2;
        if (n && d < near) [best, near] = [n, d];
      }
    if (best) onPick(best - 1);
    else if (picked >= 0) onPick(picked); // off all of them puts the colours back
  };
  // The list beside it has a button for each part, so there's nothing here that a keyboard would miss.
  return (
    <div class="chart" onClick={tap} style={{ aspectRatio: `${p.w} / ${p.h}`, "--shape": p.w / p.h }}>
      <Plate id={id} alt={alt} eager />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
