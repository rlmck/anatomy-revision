import { packs, packUrl } from "./atlas/structures";
import { isJourney, keepJourney } from "./journey/keep";

/** Must match the cache named in vite.config.ts. */
const CACHE = "atlas";
const ASKED = "atlas";

/** Fetches whatever parts of the 3D body aren't stored yet, and lets go of any from older versions. */
export async function keepAtlas() {
  try {
    localStorage.setItem(ASKED, "1");
  } catch {
    // It only means the atlas is fetched again when it's next opened.
  }
  if (!("caches" in window) || import.meta.env.DEV) return;
  try {
    const cache = await caches.open(CACHE);
    const want = packs.map((p) => new URL(packUrl(p), location.href).href);
    const have = new Set((await cache.keys()).map((r) => r.url));
    // One at a time, so it never gets in the way of what's being looked at.
    for (const url of want) if (!have.has(url)) await cache.add(url);
    for (const url of have) if (!want.includes(url) && !isJourney(url)) await cache.delete(url);
  } catch (e) {
    console.warn("The atlas isn't fully stored yet", e);
  }
}

/** An update can bring a new model. Anyone who has used the atlas, or the journey, gets it in the background, so it still works offline. */
export function refreshAtlas() {
  setTimeout(() => void keepJourney(), 4000);
  try {
    if (localStorage.getItem(ASKED)) setTimeout(() => void keepAtlas(), 4000);
  } catch {
    // No storage, so nothing to refresh.
  }
}
/** Whether the 3D body has been opened on this device before. */
export const hasAsked = () => {
  try {
    return !!localStorage.getItem(ASKED);
  } catch {
    return false;
  }
};
/** Whether one part of the 3D body is on this device. */
export const stored = async (pack: (typeof packs)[number]) => "caches" in window && !!(await (await caches.open(CACHE)).match(new URL(packUrl(pack), location.href).href));
