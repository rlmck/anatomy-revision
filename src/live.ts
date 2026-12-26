/** There's one 3D view, so only one thing on the page can be live at a time. The last to ask has it, and the one before goes back to its still picture. */
let stopLast: (() => void) | null = null;
export function claim(stop: () => void) {
  if (stopLast !== stop) stopLast?.();
  stopLast = stop;
}

/**
 * Several movements can be in view at once, but only one can run. The one that's running keeps going until it's mostly
 * out of view, and then one that's been waiting takes over. Each is known by the function that starts it.
 */
const waiting = new Set<() => void>();
let running: (() => void) | null = null;
export const runs = (go: () => void) => void (running = go);
export const stops = (go: () => void) => void (running === go && (running = null));
/** It's come into view. One that's already mostly out of view gives way to it. */
export function arrive(go: () => void) {
  waiting.add(go);
  if (!running || (running !== go && !waiting.has(running))) go();
}
/** It's no longer in view, or it's been stopped by hand. If it was running, another in view takes over. */
export function leave(go: () => void, pass = true) {
  waiting.delete(go);
  if (pass && (!running || running === go)) [...waiting].at(-1)?.();
}
