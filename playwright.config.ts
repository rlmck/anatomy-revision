import { defineConfig } from "@playwright/test";

// Most tests are about what happens, not how it moves, so they run with motion off. e2e/motion.spec.ts turns it on.
const common = { browserName: "chromium" as const, baseURL: "http://localhost:4179/anatomy-revision/", locale: "en-GB", timezoneId: "Europe/London", contextOptions: { reducedMotion: "reduce" as const } };

// GitHub's machines have four cores and no graphics chip, so the 3D body draws slowly there. They get longer, and do less at once.
const slow = !!process.env.CI;

// On the owner's Windows computer the graphics chip draws the body, as it does on a real phone. Without this, several browsers draw it in software at once and time out.
const chip = !slow && process.platform === "win32" ? { launchOptions: { args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] } } : {};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: slow ? 2 : 8, // twelve take just as long, and each test waits longer for its turn
  timeout: slow ? 150_000 : 30_000,
  expect: { timeout: slow ? 20_000 : 5_000 },
  reporter: [["list"]],
  use: common,
  globalTeardown: "./e2e/gallery.ts",
  webServer: { command: "npx vite build && node e2e/server.mjs", url: "http://localhost:4179/anatomy-revision/", reuseExistingServer: false, timeout: 60_000 },
  projects: [
    { name: "phone", use: { ...common, ...chip, viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } },
    { name: "laptop", use: { ...common, ...chip, viewport: { width: 1280, height: 800 } } },
  ],
});
