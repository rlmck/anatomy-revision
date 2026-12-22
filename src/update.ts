import { registerSW } from "virtual:pwa-register";
import type { App } from "./app";
import { refreshAtlas } from "./offline";

/** "ready" once every file is stored and the app works with the network off. */
export type Offline = "ready" | "getting-ready" | "unavailable";
let offline: Offline = "serviceWorker" in navigator ? "getting-ready" : "unavailable";
const listeners = new Set<() => void>();

const set = (v: Offline) => {
  offline = v;
  for (const fn of listeners) fn();
};
export const offlineState = () => offline;
export const onOffline = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Installs updates by themselves, but never in the middle of a question. */
export function keepUpdated(app: App) {
  if (!("serviceWorker" in navigator)) return;
  if (import.meta.env.DEV) return set("unavailable");
  let waiting = false;
  const apply = registerSW({
    immediate: true,
    onOfflineReady: () => set("ready"),
    onNeedRefresh() {
      waiting = true;
      tryNow();
    },
    onRegisteredSW(_url, reg) {
      // A phone app can stay open for days, so look for an update each time it comes back to the front.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) reg?.update().catch(() => {});
      });
    },
    onRegisterError: () => set("unavailable"),
  });
  const tryNow = () => {
    if (waiting && app.screen === "today") {
      waiting = false;
      void apply(true);
    }
  };
  app.subscribe(tryNow);
  refreshAtlas();
  void navigator.serviceWorker.ready.then(() => set("ready"));
}
