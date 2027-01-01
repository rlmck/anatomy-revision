import FILE from "./file.json";

/** The same cache as the atlas's body, named in vite.config.ts, so the service worker answers from it with no signal. */
const CACHE = "atlas";
export const journeyUrl = `${import.meta.env.BASE_URL}atlas/${FILE.file}`;
export const isJourney = (url: string) => /\/atlas\/journey-[^/]+$/.test(url);

/**
 * Keeps the journey's 3D world on this device once it's been opened (`now`), and swaps it for the newest after an update.
 * It's 2 MB, so nobody has to fetch it who never opens the journey.
 */
export async function keepJourney(now = false) {
  if (!("caches" in window) || import.meta.env.DEV) return;
  try {
    const cache = await caches.open(CACHE);
    const want = new URL(journeyUrl, location.href).href;
    const have = (await cache.keys()).map((r) => r.url).filter(isJourney);
    if (!have.length && !now) return;
    if (!have.includes(want)) await cache.add(want);
    for (const url of have) if (url !== want) await cache.delete(url);
  } catch (e) {
    console.warn("The journey isn't stored yet", e);
  }
}
