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

/** What the last look for a newer version found. "late" is when one is out but this device can't fetch it yet. */
export type Check = "none" | "checking" | "newest" | "downloading" | "late" | "failed";
let check: Check = "none";
export const checkState = () => check;
const setCheck = (v: Check) => {
  check = v;
  for (const fn of listeners) fn();
};

let reg: ServiceWorkerRegistration | undefined;

const IN_SESSION = "in-session";
/** Refreshing one window refreshes them all, so a window in the middle of a session holds a lock until it's over. */
export function holdUpdates() {
  let over = () => {};
  const held = new Promise<void>((done) => (over = done));
  void navigator.locks?.request(IN_SESSION, { mode: "shared" }, () => held);
  return () => over();
}

/** Runs `go` unless a window is in the middle of a session. Says whether it ran. */
async function unlessInSession(go: () => Promise<void>) {
  if (!navigator.locks) return go().then(() => true);
  return navigator.locks.request(IN_SESSION, { ifAvailable: true }, async (lock) => {
    if (lock) await go();
    return !!lock;
  });
}

/** Switches to the new version. Every answer was saved as it was given, so nothing is lost. */
export async function refresh() {
  if (update === "refreshing") return;
  const ran = await unlessInSession(() => {
    setUpdate("refreshing");
    reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
    // The page reloads when the new version takes over. If that's never heard, reload anyway.
    setTimeout(() => location.reload(), 5000);
    return new Promise<void>(() => {});
  });
  if (!ran) setUpdate("busy");
}

/**
 * Called before anything is drawn. If a new version is already stored, the app opens straight into it. Without this, an app
 * that Android kept open, or that's open in a second window, would go on starting the old version.
 */
export async function openNewest() {
  if (!("serviceWorker" in navigator) || import.meta.env.DEV) return;
  try {
    const waiting = (await navigator.serviceWorker.getRegistration())?.waiting;
    if (!waiting || !navigator.serviceWorker.controller) return;
    await unlessInSession(async () => {
      const over = new Promise<boolean>((done) => {
        navigator.serviceWorker.addEventListener("controllerchange", () => done(true), { once: true });
        // Opening the old version is better than not opening.
        setTimeout(() => done(false), 3000);
      });
      waiting.postMessage({ type: "SKIP_WAITING" });
      if (!(await over)) return;
      location.reload();
      await new Promise(() => {});
    });
  } catch (e) {
    console.warn("Couldn't switch to the new version", e);
  }
}

/** Shows the message once a new version is stored. Called for every new version, so a failed download doesn't hide the next one. */
function watch(sw: ServiceWorker | null) {
  if (!sw) return;
  setCheck("downloading");
  sw.addEventListener("statechange", () => {
    if (sw.state === "installed") {
      setCheck("none");
      if (navigator.serviceWorker.controller) setUpdate("waiting");
      else void lookForUpdate(); // the first visit, which has only just stored this version
    }
    // Files already fetched are kept, so the next look carries on from there.
    else if (sw.state === "redundant" && !reg?.installing && !reg?.waiting) setCheck("failed");
  });
}

/** Asks the site which version is newest, going round every cache, and starts fetching it if it isn't this one. */
export async function lookForUpdate() {
  if (!reg || check === "checking" || check === "downloading") return;
  setCheck("checking");
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`version.json: ${res.status}`);
    const { version } = (await res.json()) as { version: string };
    await reg.update();
    if (reg.installing) setCheck("downloading");
    else setCheck(version === __VERSION__ ? "newest" : "late");
  } catch {
    setCheck("failed");
  }
}

const HOUR = 3_600_000;
/**
 * Fetches new versions in the background. One is switched on by a tap, when the app is opened, or on coming back to it.
 * `canSwitch` says whether the screen has nothing on it that a reload would lose.
 */
export function keepUpdated(canSwitch: () => boolean) {
  if (!("serviceWorker" in navigator)) return;
  if (import.meta.env.DEV) return set("unavailable");
  const sw = navigator.serviceWorker;
  // Nothing to reload for on a first visit, when no version was in charge before.
  if (sw.controller) sw.addEventListener("controllerchange", () => location.reload(), { once: true });
  const look = () => {
    if (navigator.onLine) void lookForUpdate();
  };
  sw.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: "none" }).then(
    (r) => {
      reg = r;
      r.addEventListener("updatefound", () => watch(r.installing));
      watch(r.installing);
      if (r.waiting && sw.controller) setUpdate("waiting");
      look();
      // A phone app can stay open for days, and a laptop window can stay in front for hours.
      setInterval(look, HOUR);
      addEventListener("online", look);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        if (r.waiting && update !== "none" && canSwitch()) void refresh();
        else look();
      });
    },
    () => set("unavailable"),
  );
  refreshAtlas();
  void sw.ready.then(() => set("ready"));
}
