import type { RefObject } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { reduced } from "./motion";

export interface DragEnds {
  /** Moving: what's under the finger, and where the finger is. */
  over?(target: HTMLElement | null, x: number, y: number): void;
  /** Let go. The thing dragged is back in its own place by now, so anything that moves it glides from `from`. */
  drop(target: HTMLElement | null, from: DOMRect, moved: [x: number, y: number]): void;
}

/** How far a thing leans as it's dragged sideways. */
export const tilt = (dx: number) => `rotate(${Math.max(-7, Math.min(7, dx / 26))}deg)`;

/**
 * Lets something be dragged as well as tapped. A small movement is still a tap, so the click that follows does the work,
 * for keyboards and screen readers too. `still` keeps the thing itself where it is, for pulling a line out of it.
 */
export function drag(e: PointerEvent, targets: string, { over, drop }: DragEnds, still = false) {
  const el = e.currentTarget as HTMLElement;
  if (e.button || !e.isPrimary || (el as HTMLButtonElement).disabled) return;
  const [sx, sy] = [e.clientX, e.clientY];
  let on = false;
  const find = (x: number, y: number) => document.elementsFromPoint(x, y).map((n) => n.closest<HTMLElement>(targets)).find((n) => n && n !== el) ?? null;
  const move = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    const [dx, dy] = [m.clientX - sx, m.clientY - sy];
    if (!on && Math.hypot(dx, dy) < 9) return;
    // Not a class, because drawing the screen again could write over it.
    if (!on) el.dataset.held = "";
    on = true;
    if (!still) el.style.transform = `translate(${dx}px, ${dy}px) ${tilt(dx)}`;
    over?.(find(m.clientX, m.clientY), m.clientX, m.clientY);
  };
  const stop = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", stop);
    removeEventListener("pointercancel", stop);
    if (!on) return;
    // The browser still sends a click after a drag with a mouse. It isn't a tap.
    const swallow = (c: MouseEvent) => (c.stopPropagation(), c.preventDefault());
    el.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => el.removeEventListener("click", swallow, { capture: true }), 50);
    const from = el.getBoundingClientRect();
    delete el.dataset.held;
    el.style.transform = "";
    const given = m.type === "pointercancel";
    over?.(null, m.clientX, m.clientY);
    const target = given ? null : find(m.clientX, m.clientY);
    drop(target, from, given ? [0, 0] : [m.clientX - sx, m.clientY - sy]);
    // Let go over nothing, so it goes home.
    if (!target && !still && !reduced()) el.animate([{ transform: `translate(${m.clientX - sx}px, ${m.clientY - sy}px) ${tilt(m.clientX - sx)}` }, { transform: "translate(0, 0) rotate(0)" }], { duration: 260, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" });
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", stop);
  addEventListener("pointercancel", stop);
}

/**
 * Things that change places glide there. Mark each with data-glide and a name of its own. Call what this returns to say
 * where something should set off from, such as where a finger let go of it.
 */
export function useGlide(box: RefObject<HTMLElement | null>) {
  const was = useRef(new Map<string, [number, number]>());
  const own = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const b = box.current?.getBoundingClientRect();
    if (!b) return;
    const now = new Map<string, [number, number]>();
    for (const el of box.current!.querySelectorAll<HTMLElement>("[data-glide]")) {
      const id = el.dataset.glide!;
      // Under a finger, so it's where the finger put it.
      if (el.dataset.held !== undefined) {
        if (was.current.has(id)) now.set(id, was.current.get(id)!);
        continue;
      }
      const going = el.getAnimations().filter((a) => a.id === "glide");
      const mid = going.length ? el.getBoundingClientRect() : null;
      for (const a of going) a.cancel();
      const r = el.getBoundingClientRect();
      const set = own.current.get(id);
      const old = was.current.get(id);
      const at: [number, number] = [r.x - b.x, r.y - b.y];
      now.set(id, at);
      const start = set ? [set.x - b.x, set.y - b.y] : mid ? [mid.x - b.x, mid.y - b.y] : old;
      if (!start || reduced()) continue;
      const [dx, dy] = [start[0]! - at[0], start[1]! - at[1]];
      if (Math.hypot(dx, dy) > 1) el.animate([{ transform: `translate(${dx}px, ${dy}px)`, zIndex: 2 }, { transform: "none", zIndex: 2 }], { id: "glide", duration: 340, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" });
    }
    was.current = now;
    own.current.clear();
  });
  return (id: string, from: DOMRect) => void own.current.set(id, from);
}
