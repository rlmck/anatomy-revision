import { expect } from "@playwright/test";
import { answer, BODY_WAIT, DAY, EVENING, open, play, presser, stored, test } from "./helpers";

/** Ordinary ways of using it that have gone wrong: hurried taps, going back, two windows, and odd window sizes. */

test("a double tap doesn't also press the button that takes its place", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "two clicks with a mouse are the same thing");
  await open(page);
  const start = (await page.getByRole("button", { name: "Start today's session" }).boundingBox())!;
  for (let i = 0; i < 2; i++) await page.touchscreen.tap(start.x + start.width / 2, start.y + start.height / 2);
  await expect(page.locator(".count")).toHaveText(/^1 of/);
  await page.waitForTimeout(500);
  // Not turned over by the second tap, which landed on the card.
  const b = (await page.getByRole("button", { name: "Show answer" }).boundingBox())!;
  // Where "Knew it" is about to be.
  const [x, y] = [b.x + b.width * 0.75, b.y + b.height / 2];
  await page.touchscreen.tap(x, y);
  await expect(page.locator(".rate")).toBeVisible();
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(700);
  await expect(page.locator(".count")).toHaveText(/^1 of/);
  await page.touchscreen.tap(x, y);
  await expect(page.locator(".count")).toHaveText(/^2 of/);
});

test("going back finds the same place in a long list, whatever was opened from it", async ({ page }) => {
  await open(page);
  const box = page.locator("#app");
  for (const [list, link] of [["guides", "About"], ["cases", ".case-list button >> nth=9"]] as const) {
    await page.goto(`./#/${list}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await box.evaluate((e) => e.scrollTo(0, 700));
    const at = await box.evaluate((e) => e.scrollTop);
    expect(at).toBeGreaterThan(200);
    await (link === "About" ? page.getByRole("link", { name: "About" }) : page.locator(link)).evaluate((e) => (e as HTMLElement).click());
    await expect(page).not.toHaveURL(new RegExp(`${list}$`));
    await page.goBack();
    await expect.poll(() => box.evaluate((e) => e.scrollTop), list).toBe(at);
  }
});

test("Search has the keyboard to itself, and opens the same card twice", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Search" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter"); // the button that closes it
  await expect(page.locator("dialog.search")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Search" })).toBeFocused();
  await page.goto("./#/practice");
  await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
  await page.keyboard.press("/");
  await page.locator("dialog.search .field button").focus();
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/practice$/);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.search")).toHaveCount(0);
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("/");
    await page.keyboard.type("valgus");
    await page.keyboard.press("Enter");
    await expect(page.locator("dialog.card-sheet h2").first()).toHaveText("Valgus");
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog.card-sheet")).toHaveCount(0);
  }
});

test("two windows don't write over each other", async ({ page, context }) => {
  await open(page);
  await page.keyboard.press("Enter");
  const other = await context.newPage();
  await open(other);
  await answer(page, presser(page, "keyboard", false), 4);
  await expect(other.getByRole("button", { name: /Carry on|Continue/ })).toBeVisible();
  await other.keyboard.press("Enter");
  await expect(other.locator(".count")).toHaveText(/^4 of/);
  await answer(other, presser(other, "keyboard", false), 5);
  await expect(page.locator(".count")).toHaveText(/^5 of/);
  expect((await stored(page)).cards).toHaveLength(4);
});

test("a finish screen left open overnight gives way to a new day", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");
  await page.clock.setSystemTime(EVENING + DAY);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Today's session");
});

test("the groups in Sort it never cover the result", async ({ page, hasTouch }) => {
  if (hasTouch) await page.setViewportSize({ width: 360, height: 640 });
  await open(page);
  await page.goto("./#/games");
  await page.getByRole("button", { name: /Which plane/ }).click();
  await play(page, "keyboard", false);
  const [bins, result] = [(await page.locator(".bin").last().boundingBox())!, (await page.locator(".verdict h2").boundingBox())!];
  expect(result.y).toBeGreaterThanOrEqual(bins.y + bins.height);
});

test("on its side or in half a screen, the answer comes before Next and nothing runs off the edge", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "a laptop window has the room");
  for (const [width, height] of [[844, 390], [412, 500]] as const) {
    await page.setViewportSize({ width, height });
    await open(page);
    expect(await page.locator("#app").evaluate((e) => e.scrollWidth - e.clientWidth), `${width}`).toBe(0);
    await page.goto("./#/practice");
    await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
    await page.keyboard.press("q");
    await page.keyboard.press("1");
    await expect(page.locator(".verdict h2")).toBeVisible();
    const top = async (s: string) => (await page.locator(s).first().boundingBox())!.y;
    expect(await top(".quiz h1")).toBeLessThan(await top(".verdict h2"));
    expect(await top(".verdict h2")).toBeLessThan(await top(".quiz footer .btn"));
    await page.goto("./");
  }
});

test("Practice keeps its choices together when there's a round to carry on with", async ({ page, hasTouch }) => {
  test.skip(!!hasTouch, "one column on a phone");
  await open(page);
  await page.goto("./#/practice");
  await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
  await page.keyboard.press("c");
  await expect(page.locator(".count")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("radio", { name: "Musculoskeletal" }).check({ force: true });
  const [banner, subjects] = [(await page.locator(".pulse-door").boundingBox())!, (await page.locator(".subjects").boundingBox())!];
  expect(subjects.y - banner.y - banner.height).toBeLessThan(60);
});

test.describe(() => {
  test.use({ expected: /ERR_FAILED|Failed to load resource|ServiceWorker|Couldn't look/ });
  test("a first save that's cut short starts again by itself", async ({ page, context, browserName }) => {
    test.skip(browserName === "webkit", "Playwright can only cut off a service worker in Chromium");
    let broken = true;
    await context.route(/plates\/.*\.avif/, (r) => (broken && r.request().serviceWorker() ? r.abort() : r.continue()));
    await page.goto("./#/about");
    await expect.poll(() => page.evaluate(async () => !(await navigator.serviceWorker.getRegistration())), { timeout: BODY_WAIT }).toBe(true);
    broken = false;
    await page.evaluate(() => dispatchEvent(new Event("online")));
    await expect(page.getByText("Ready to use with no signal.")).toBeVisible({ timeout: BODY_WAIT });
    // And the page that was open all along works with no signal, without being opened again.
    await context.setOffline(true);
    await page.getByRole("link", { name: "Guides" }).click();
    await page.locator(".covers img").last().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator(".covers img").evaluateAll((l) => l.every((i) => (i as HTMLImageElement).naturalWidth > 0 || !(i as HTMLImageElement).complete))).toBe(true);
    await page.getByRole("link", { name: "Atlas" }).click();
    await expect(page.getByRole("alert")).toContainText("needs a connection the first time");
  });
});
