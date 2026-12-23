import { useEffect, useReducer, useRef, useState } from "preact/hooks";

const KEY = "no-clock";
/** Whether games are played without a clock. Kept on the device, like the theme. */
export function useClockless(): [boolean, (off: boolean) => void] {
  const [off, set] = useState(() => {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  });
  return [
    off,
    (v) => {
      set(v);
      try {
        if (v) localStorage.setItem(KEY, "1");
        else localStorage.removeItem(KEY);
      } catch {
        // It still holds for this game.
      }
    },
  ];
}

/** Seconds that only pass while the game is running and the app is in front. */
export function useClock(running: boolean, extra = 0) {
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const kept = useRef(0);
  const since = useRef<number | null>(null);
  const read = () => kept.current + (since.current === null ? 0 : (performance.now() - since.current) / 1000) + extra;
  useEffect(() => {
    if (!running) return;
    const go = () => (since.current ??= performance.now());
    const hold = () => {
      if (since.current !== null) kept.current += (performance.now() - since.current) / 1000;
      since.current = null;
    };
    const seen = () => (document.visibilityState === "visible" ? go() : hold());
    seen();
    document.addEventListener("visibilitychange", seen);
    const each = setInterval(() => tick(0), 200);
    return () => {
      hold();
      clearInterval(each);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [running]);
  return read;
}
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
