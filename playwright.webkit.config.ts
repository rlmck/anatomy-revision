import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// The main journeys in the engine Safari uses. Not part of `npm run e2e`, because GitHub's machines would take too long over it.
const webkit = { browserName: "webkit" as const };
export default defineConfig({
  ...base,
  workers: 10,
  timeout: 60_000,
  globalTeardown: undefined,
  outputDir: "test-results/webkit",
  testMatch: /(session|play|motion|progress)\.spec/,
  projects: base.projects!.map((p) => ({ ...p, name: `webkit-${p.name}`, use: { ...p.use, ...webkit } })),
});
