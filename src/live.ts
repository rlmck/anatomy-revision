/** There's one 3D view, so only one thing on the page can be live at a time. The last to ask has it, and the one before goes back to its still picture. */
let stopLast: (() => void) | null = null;
export function claim(stop: () => void) {
  if (stopLast !== stop) stopLast?.();
  stopLast = stop;
}
