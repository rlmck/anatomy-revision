import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { BODY_WAIT, installed, test } from "./helpers";

/** What the journey leaves on the window for its tools and these tests. `held` stops its clock, and `step` moves it by hand, so nothing waits on how fast this computer draws. */
interface Lesson {
  held: boolean;
  here: { i: number; on: boolean; held: boolean; wait: string | null; st: { answered?: boolean } };
  ALL: { id: string; c: { name: string }; b: { say?: string; ask?: { q: string; why: string; right: number; a: string[] } } }[];
  begin(i: number): void;
  step(s: number): void;
  float(s: number): void;
  render(s: number): void;
}
declare global {
  interface Window { lesson: Lesson }
}
const arrive = async (page: Page) => {
  await expect(page.locator("#go")).toBeEnabled({ timeout: BODY_WAIT });
  await page.evaluate(() => void (window.lesson.held = true));
};
const run = (page: Page, secs: number) => page.evaluate((s) => { for (let k = 0; k < s / 0.1; k++) window.lesson.step(0.1); for (let k = 0; k < 8; k++) window.lesson.float(0.1); window.lesson.render(0.04); }, secs);
const look = async (page: Page, name: string, project: string) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  await page.evaluate(() => window.lesson.render(0.04));
  await page.screenshot({ path: `test-results/screens/${name}-${project}-dark.png` });
  // Nothing can measure the contrast of words over a moving picture, so that rule is left to the eye.
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).disableRules(["color-contrast"]).analyze();
  expect.soft(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), name).toEqual([]);
};
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the journey opens from Guides, plays, and leads back", async ({ page }, info) => {
  test.slow();
  await page.goto("./#/guides");
  await page.getByRole("link", { name: /Inside the nervous system/ }).click();
  await arrive(page);
  await run(page, 0.5);
  await look(page, "90-journey", info.project.name);

  await page.getByRole("button", { name: "Start" }).click();
  await run(page, 4);
  const first = await page.evaluate(() => window.lesson.ALL[0]!.b.say!.replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1"));
  await expect(page.locator("#cap")).toHaveText(first);
  await look(page, "91-journey-playing", info.project.name);

  await page.getByRole("button", { name: "Pause" }).click();
  const at = await page.evaluate(() => window.lesson.here.i);
  await run(page, 30);
  expect(await page.evaluate(() => window.lesson.here.i)).toBe(at);
  await page.getByRole("button", { name: "Play" }).click();
  await run(page, 30);
  expect(await page.evaluate(() => window.lesson.here.i)).toBeGreaterThan(at);

  // Anyone who'd like more time can have it wait after every line.
  await page.getByRole("button", { name: /See all the chapters/ }).click();
  await page.getByRole("button", { name: "Wait for me after each line" }).click();
  await page.getByRole("button", { name: "Close" }).first().click();
  const line = await page.evaluate(() => window.lesson.here.i);
  await run(page, 60);
  expect(await page.evaluate(() => window.lesson.here.i)).toBe(line);
  await page.getByRole("button", { name: "Carry on" }).click();
  expect(await page.evaluate(() => window.lesson.here.i)).toBe(line + 1);

  // There's no narrator, only sound effects, and turning those off is remembered.
  await page.getByRole("button", { name: "Turn sound off" }).click();
  await page.getByRole("button", { name: /See all the chapters/ }).click();
  await expect(page.getByRole("dialog", { name: "Chapters" })).toBeVisible();
  await expect(page.locator("#contents")).not.toContainText(/narrat|voice/i);
  await look(page, "92-journey-chapters", info.project.name);
  await page.getByRole("button", { name: "Back to the app" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Guides" })).toBeVisible();

  await page.goto("./journey.html");
  await arrive(page);
  await expect(page.locator("#go")).toHaveText("Carry on");
  await expect(page.locator("#mute")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#title .leave").click();
  await expect(page.getByRole("heading", { level: 1, name: "Guides" })).toBeVisible();
});

test("a question waits for an answer, then explains it, and a word opens its card", async ({ page }, info) => {
  test.slow();
  await page.goto("./journey.html");
  await arrive(page);
  const ask = await page.evaluate(() => {
    const i = window.lesson.ALL.findIndex((x) => x.b.ask);
    window.lesson.begin(i);
    return { i, ...window.lesson.ALL[i]!.b.ask! };
  });
  await run(page, 20);
  expect(await page.evaluate(() => window.lesson.here.i)).toBe(ask.i);
  await expect(page.locator("#cap")).toHaveText(ask.q);
  const right = page.locator("#picks button").nth(ask.right);
  await expect(right).toBeVisible();
  expect(await page.locator("#picks button").evaluateAll((all) => all.map((b) => b.className))).toEqual(ask.a.map(() => ""));
  await look(page, "93-journey-question", info.project.name);
  await right.click();
  await expect(right).toHaveClass("right");
  await expect(page.locator("#cap")).toContainText(ask.why.replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1"));

  await page.evaluate(() => window.lesson.begin(window.lesson.ALL.findIndex((x) => /\*\*/.test(x.b.say ?? ""))));
  await run(page, 2);
  await page.locator(".term").first().click();
  await expect(page.locator("#fact")).toBeVisible();
  await look(page, "94-journey-card", info.project.name);
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.locator("#fact")).toBeHidden();
});

// The line that's leaving once took on the look of the link back to the app, and shrank and broke into columns as it went.
test("the words hold still as they leave, going on and going back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./journey.html");
  await arrive(page);
  await page.evaluate(() => window.lesson.begin(window.lesson.ALL.findIndex((x) => x.id === "brain-folds-2")));
  for (const way of ["Next", "Back"]) {
    await expect(page.locator("#cap p")).toHaveCount(1);
    await expect(page.locator("#cap p:not(.out, .pre) .term")).toBeVisible();
    const [before, after, leaving] = await page.evaluate((name) => {
      const p = document.querySelector("#cap p")!, looks = () => { const r = document.createRange(), s = getComputedStyle(p); r.selectNodeContents(p); return JSON.stringify([s.display, s.fontSize, s.fontWeight, s.color, ...[...r.getClientRects()].map((q) => [q.left, q.top, q.width].map(Math.round))]); };
      const was = looks(); document.querySelector<HTMLElement>(`#ctl [aria-label="${name}"]`)!.click(); return [was, looks(), p.classList.contains("out")];
    }, way);
    expect(leaving).toBe(true);
    expect(after).toBe(before);
    if (way === "Next") { await expect(page.locator("#cap")).toContainText("gyrus"); await page.evaluate(() => window.lesson.begin(window.lesson.ALL.findIndex((x) => x.id === "brain-folds-2"))); await expect(page.locator("#cap")).toContainText("cortex"); }
  }
});

test.describe(() => {
  test.use({ expected: /ERR_FAILED|ERR_INTERNET_DISCONNECTED/ });
  test("the journey works with no signal once it's been opened, and says so if it hasn't", async ({ page, context }) => {
    test.slow();
    await installed(page);
    await context.setOffline(true);
    await page.goto("./journey.html");
    await expect(page.locator("#lead")).toContainText("needs a connection the first time");
    await context.setOffline(false);
    await page.reload();
    await arrive(page);
    await expect.poll(() => page.evaluate(async () => (await (await caches.open("atlas")).keys()).filter((r) => r.url.includes("/journey-")).length)).toBe(1);
    await context.setOffline(true);
    await page.reload();
    await arrive(page);
    await page.getByRole("button", { name: "Start" }).click();
    await run(page, 3);
    await expect(page.locator("#cap")).not.toBeEmpty();
  });
});
