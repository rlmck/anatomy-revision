import { registerSW } from "virtual:pwa-register";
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

/** A new version is stored and waits for a tap. "refreshing" once tapped, "busy" if another window is in the middle of a session. */
export type Update = "none" | "waiting" | "refreshing" | "busy";
let update: Update = "none";
export const updateState = () => update;
const setUpdate = (v: Update) => {
  update = v;
  for (const fn of listeners) fn();
};
let apply: () => Promise<void> = async () => {};

const IN_SESSION = "in-session";
/** Refreshing one window refreshes them all, so a window in the middle of a session holds a lock until it's over. */
export function holdUpdates() {
  let over = () => {};
  const held = new Promise<void>((done) => (over = done));
  void navigator.locks?.request(IN_SESSION, { mode: "shared" }, () => held);
  return () => over();
}

/** Switches to the new version. Every answer was saved as it was given, so nothing is lost. */
export async function refresh() {
  if (update === "refreshing") return;
  const go = () => {
    setUpdate("refreshing");
    void apply();
    // The page reloads when the new version takes over. If that's never heard, reload anyway.
    setTimeout(() => location.reload(), 5000);
    return new Promise<void>(() => {});
  };
  if (!navigator.locks) return go();
  await navigator.locks.request(IN_SESSION, { ifAvailable: true }, (lock) => (lock ? go() : setUpdate("busy")));
}

/** Fetches new versions in the background. One is only switched on by a tap, or when the app is next opened after being closed. */
export function keepUpdated() {
  if (!("serviceWorker" in navigator)) return;
  if (import.meta.env.DEV) return set("unavailable");
  apply = registerSW({
    immediate: true,
    onOfflineReady: () => set("ready"),
    onNeedRefresh: () => setUpdate("waiting"),
    onRegisteredSW(_url, reg) {
      // A phone app can stay open for days, so look for an update each time it comes back to the front.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) reg?.update().catch(() => {});
      });
    },
    onRegisterError: () => set("unavailable"),
  });
  refreshAtlas();
  void navigator.serviceWorker.ready.then(() => set("ready"));
}
