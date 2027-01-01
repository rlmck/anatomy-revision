import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";
import { writeFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

// GitHub Pages serves the site from /<repo name>/, so the built app must work from a sub-path.
const BASE = "/anatomy-revision/";

// Shown in About, so it's easy to tell which version a phone is running. GitHub numbers each publish.
const RUN = process.env.GITHUB_RUN_NUMBER;
const DATE = new Date().toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "Europe/London" });
const VERSION = RUN ? `Version ${RUN}. Published ${DATE} (${process.env.GITHUB_SHA?.slice(0, 7)}).` : `Test version. Built ${DATE}.`;

/**
 * `strip` is the bar Android draws below the tabs, and it can't change with the subject. So it's --strip in style.css, which
 * every screen fades into, and src/theme.ts picks between light and dark.
 */
const manifest = (strip: string) => ({
  name: "Anatomy revision",
  short_name: "Anatomy",
  description: "A short, ready-mixed anatomy session every day. Works offline.",
  lang: "en-GB",
  start_url: BASE,
  scope: BASE,
  display: "standalone" as const,
  orientation: "any" as const,
  // Shown only while the app opens. Dark in both themes, matching the icon, so a dark room never gets a white flash.
  background_color: "#111c25",
  theme_color: strip,
  icons: [
    { src: "icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});

/**
 * Workbox stores the app's 400 or so files one after another, which took over a minute on a first visit. This stores them
 * six at a time, into the cache Workbox is about to fill and under the names it uses. Workbox still goes through the
 * whole list and fetches whatever is missing, so if this ever stops matching, saving is only slow again.
 */
const fill = (list: [url: string, revision: string | null][]) => `const list = ${JSON.stringify(list)};
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const cache = await caches.open("workbox-precache-v2-" + registration.scope);
  const have = new Set((await cache.keys()).map((r) => r.url));
  const some = async () => {
    // From the end, because Workbox begins at the start.
    for (let next; (next = list.pop()); ) {
      const [url, revision] = next;
      const name = new URL(url, location.href);
      if (revision) name.searchParams.set("__WB_REVISION__", revision);
      if (have.has(name.href)) continue;
      const res = await fetch(url, { cache: revision ? "reload" : "default", credentials: "same-origin" }).catch(() => null);
      // With no room left, fetching the rest would only use up data.
      if (res && res.ok) await cache.put(name.href, res).catch(() => (list.length = 0));
    }
  };
  await Promise.all(Array.from({ length: 6 }, some));
})()));
`;

export default defineConfig(({ command }) => ({
  define: { __VERSION__: JSON.stringify(VERSION) },
  base: command === "build" ? BASE : "/",
  plugins: [
    preact(),
    {
      name: "extra-files",
      apply: "build",
      generateBundle() {
        this.emitFile({ type: "asset", fileName: "manifest-dark.webmanifest", source: JSON.stringify(manifest("#12222e")) });
        // Never stored on the device, so the app can always ask which version is newest. See src/update.ts.
        this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ version: VERSION }) });
      },
    },
    VitePWA({
      // A new version waits, and is only switched on from a screen where nothing is in progress. See src/update.ts.
      registerType: "prompt",
      injectRegister: false,
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,avif,woff2,webmanifest}"],
        // Takes charge of the page on the first visit too, so pictures and screens not seen yet work as soon as it's ready.
        clientsClaim: true,
        importScripts: ["fill.js"],
        manifestTransforms: [
          (list) => {
            writeFileSync("dist/fill.js", fill(list.map(({ url, revision }) => [url, revision])));
            return { manifest: list, warnings: [] };
          },
        ],
        // The 3D body is 5 MB, so it's only fetched once the atlas is opened, and then kept. See src/offline.ts.
        runtimeCaching: [{ urlPattern: /\/atlas\/[^/]+\.bin$/, handler: "CacheFirst", options: { cacheName: "atlas", cacheableResponse: { statuses: [200] } } }],
        cleanupOutdatedCaches: true,
      },
      manifest: manifest("#ffffff"),
    }),
    {
      // The journey is its own page. It mustn't name a manifest, or the phone could swap the dark one for the light one.
      name: "journey-page",
      apply: "build",
      enforce: "post",
      transformIndexHtml: { order: "post", handler: (html, { path }) => (path.endsWith("journey.html") ? html.replace(/<link rel="manifest"[^>]*>/, "") : html) },
    },
  ],
  build: { rolldownOptions: { input: ["index.html", "journey.html"] } },
  test: { include: ["tests/**/*.test.ts"] },
}));
