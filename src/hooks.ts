import { useEffect, useLayoutEffect, useReducer, useRef } from "preact/hooks";
import type { App } from "./app";
import { checkState, offlineState, onOffline, updateState } from "./update";

export function useApp(app: App) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  // Straight away rather than after the first paint, or a change in that gap would never be drawn.
  useLayoutEffect(() => app.subscribe(() => redraw(0)), [app]);
}

export function useOffline() {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onOffline(() => redraw(0)), []);
  return offlineState();
}

export function useUpdate() {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => onOffline(() => redraw(0)), []);
  return updateState();
}

export function useUpdateCheck() {
  useUpdate();
  return checkState();
}

/**
 * Keyboard shortcuts. Enter and Space are left alone when a button or link has focus, because the browser already
 * turns them into a click there and the action would run twice.
 */
export function useKeys(keys: Record<string, (() => void) | undefined>) {
  const latest = useRef(keys);
  latest.current = keys;
  // A layout effect, so a key pressed the instant a question appears isn't lost.
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ctrl+Z and Cmd+Z take back an answer as well as Z does.
      const undo = (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z";
      // Search and the list of topics cover the page, and their keys are their own.
      if (document.querySelector("dialog.search[open], dialog.picker[open]")) return;
      // Escape shuts the meaning of a word before it does anything to the page.
      if (e.key === "Escape" && document.querySelector(".looked:popover-open")) return;
      if (e.repeat || ((e.ctrlKey || e.metaKey) && !undo) || e.altKey || e.defaultPrevented) return;
      // The key may have been pressed on a screen that has just gone, and what had focus there no longer matters.
      const target = (e.target as HTMLElement).isConnected ? (e.target as HTMLElement) : document.body;
      // Radio buttons and tick boxes only need Space and the arrows, so letters and Enter still work there.
      if (target.closest("textarea, select, input:not([type=radio], [type=checkbox])") || ((e.key === " " || e.key.startsWith("Arrow")) && target.closest("input"))) return;
      if ((e.key === "Enter" || e.key === " ") && target.closest("a, button, summary")) return;
      const run = latest.current[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!run) return;
      e.preventDefault();
      run();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
}

/** Moves focus to the new heading when the content changes, so screen readers and the keyboard follow along. */
export function useFocus<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => ref.current?.focus({ preventScroll: true }), [key]);
  return ref;
}
