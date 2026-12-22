import { defineConfig } from "@playwright/test";

// Most tests are about what happens, not how it moves, so they run with motion off. e2e/motion.spec.ts turns it on.
const common = { browserName: "chromium" as const, baseURL: "http://localhost:4179/anatomy-revision/", locale: "en-GB", timezoneId: "Europe/London", contextOptions: { reducedMotion: "reduce" as const } };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 8,
  reporter: [["list"]],
  use: common,
  globalTeardown: "./e2e/gallery.ts",
  webServer: { command: "npx vite build && node e2e/server.mjs", url: "http://localhost:4179/anatomy-revision/", reuseExistingServer: false, timeout: 60_000 },
  projects: [
    { name: "phone", use: { ...common, viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } },
    { name: "laptop", use: { ...common, viewport: { width: 1280, height: 800 } } },
  ],
});
