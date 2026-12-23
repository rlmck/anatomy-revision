import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

// GitHub Pages serves the site from /<repo name>/, so the built app must work from a sub-path.
const BASE = "/anatomy-revision/";

// Shown in About, so it's easy to tell which version a phone is running. GitHub numbers each publish.
const RUN = process.env.GITHUB_RUN_NUMBER;
const DATE = new Date().toLocaleDateString("en-GB", { dateStyle: "long", timeZone: "Europe/London" });
const VERSION = RUN ? `Version ${RUN} (${process.env.GITHUB_SHA?.slice(0, 7)}), published ${DATE}.` : `Test version, built ${DATE}.`;

export default defineConfig(({ command }) => ({
  define: { __VERSION__: JSON.stringify(VERSION) },
  base: command === "build" ? BASE : "/",
  plugins: [
    preact(),
    VitePWA({
      // A new version waits, and is only switched on from a screen where nothing is in progress. See src/update.ts.
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,avif,woff2,webmanifest}"],
        // The 3D body is 4 MB, so it's only fetched once the atlas is opened, and then kept. See src/offline.ts.
        runtimeCaching: [{ urlPattern: /\/atlas\/[^/]+\.bin$/, handler: "CacheFirst", options: { cacheName: "atlas", cacheableResponse: { statuses: [200] } } }],
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: "Anatomy revision",
        short_name: "Anatomy",
        description: "A short, ready-mixed anatomy session every day. Works offline.",
        lang: "en-GB",
        display: "standalone",
        orientation: "any",
        // Shown only while the app opens. Dark in both themes, matching the icon, so a dark room never gets a white flash.
        background_color: "#111c25",
        theme_color: "#111c25",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
  test: { include: ["tests/**/*.test.ts"] },
}));
