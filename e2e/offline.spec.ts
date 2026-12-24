import { expect, type Page } from "@playwright/test";
import { answer, BODY_WAIT, cards, cases, colourIn, DAY, decide, EVENING, importOld, installed, oldProgress, play, position, presser, publish, startGame, stored, tap, test } from "./helpers";

test("works with the network off after one visit", async ({ page, context, hasTouch }) => {
  test.setTimeout(test.info().timeout * 4); // every case, picture by picture
  await page.goto("./#/about");
  await expect(page.getByText("Ready to use with no signal.")).toBeVisible({ timeout: BODY_WAIT });
  await context.setOffline(true);
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Today's session");
  expect(await page.evaluate(async () => (await document.fonts.ready).check('20px "STIX Two Text"'))).toBe(true);
  // A muscle card, so the artwork is needed too.
  const muscles = ["msk:deltoid", "msk:hamstrings", "msk:gluteus-maximus"].filter((id) => cards.some((c) => c.id === id));
  await importOld(page, oldProgress(muscles, Date.now() - DAY));
  await page.getByRole("link", { name: "Today" }).click();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect.poll(() => page.locator(".answer .art img").evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(300);
  await page.keyboard.press("2");
  await answer(page, presser(page, "keyboard", false));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");

  await page.getByRole("link", { name: "Progress" }).click();
  await expect.poll(() => page.locator(".organs img").evaluateAll((l) => l.filter((i) => (i as HTMLImageElement).naturalWidth > 100).length)).toBe(3);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save to a file" }).click()]);
  expect(file.suggestedFilename()).toMatch(/^anatomy-progress-\d{4}-\d\d-\d\d\.json$/);
  await page.getByRole("link", { name: "Practice" }).click();
  await page.keyboard.press("q");
  await answer(page, presser(page, "keyboard", false));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^\d+ of 12 right$/);

  // Every case, with all its pictures, then a game and a spoken question.
  const drawn = () => page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.goto("./#/cases");
  const names = await page.locator(".case-list b").allTextContents();
  expect(names).toHaveLength(cases.length);
  for (const name of names) {
    await page.goto("./#/cases");
    await tap(page.locator(".case-list button", { hasText: name }), hasTouch);
    const press = presser(page, "keyboard", false);
    while (!(await page.locator(".summing-up").count())) {
      await decide(page, press);
      await drawn();
      await press("next");
      await expect(page.locator(".case.answered:not(.summing-up)")).toHaveCount(0);
    }
  }
  await startGame(page, "1");
  await play(page, "keyboard", false);
  await drawn();
  await page.goto("./#/viva");
  await expect(page.getByRole("button", { name: /^Start/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator(".viva")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator(".sheet")).toBeVisible();
});

test.describe(() => {
  test.use({ expected: /ERR_FAILED|ERR_INTERNET_DISCONNECTED/ });
  test("guides and Label it work offline before the atlas has ever been opened", async ({ page, context }) => {
  await installed(page);
  await context.setOffline(true);
  await page.goto("./#/guide/shoulder");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shoulder");
  await page.keyboard.press("l");
  await expect(page.locator(".label-it .painted")).toBeVisible();
  await expect.poll(() => colourIn(page, ".label-it .painted")).toBeGreaterThan(30);
  // Nobody has opened the atlas yet, so it says why it can't be shown and offers the pictures.
  await page.goto("./#/atlas/shoulder");
  await expect(page.getByRole("alert")).toContainText("needs a connection the first time");
  });
});

test("the 3D body works offline once it has been opened", async ({ page, context }) => {
  await installed(page);
  await page.goto("./#/atlas");
  await expect(page.locator(".stage.ready")).toBeVisible({ timeout: BODY_WAIT });
  await expect.poll(() => page.evaluate(async () => (await (await caches.open("atlas")).keys()).length), { timeout: BODY_WAIT }).toBeGreaterThanOrEqual(6);
  await context.setOffline(true);
  await page.goto("./#/today");
  await page.reload();
  for (const place of ["shoulder", "brain", "heart", "lungs", "nerves", "vessels"]) {
    await page.goto(`./#/atlas/${place}`);
    await expect(page.locator(".stage.ready .tag").first()).toBeVisible({ timeout: BODY_WAIT });
  }
});

const UPDATE = /Update ready, tap to refresh/;
/** A mark on the page that a reload wipes. */
const mark = (page: Page) => page.evaluate(() => void ((window as unknown as { old: boolean }).old = true));
const marked = (page: Page) => page.evaluate(() => !!(window as unknown as { old?: boolean }).old).catch(() => true);
const isWaiting = (page: Page) => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);

test("old progress comes in, and an app update keeps it", async ({ page, baseURL }) => {
  await installed(page);
  await expect(page.getByText(/^(Version \d+\. Published \d+ \w+ \d{4} \(\w{7}\)|Test version\. Built \d+ \w+ \d{4})\.$/)).toBeVisible();
  const ids = cards.slice(0, 60).map((c) => c.id);
  await importOld(page, oldProgress(ids, EVENING + 2 * DAY));
  await expect(page.getByText("Brought in 60 cards.")).toBeVisible();
  const saved = async () => (await stored(page)).cards;
  const before = await saved();
  expect(before).toHaveLength(60);

  await mark(page);
  await expect(page.getByRole("button", { name: UPDATE })).toHaveCount(0);
  await publish(page, baseURL!);
  await expect(page.getByRole("button", { name: UPDATE })).toBeVisible();
  // It waits for the tap, even on Today.
  await page.getByRole("link", { name: "Today" }).click();
  await expect(page.getByRole("button", { name: UPDATE })).toBeVisible();
  expect(await marked(page)).toBe(true);
  await page.getByRole("button", { name: UPDATE }).click();
  await expect.poll(() => marked(page)).toBe(false);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: UPDATE })).toHaveCount(0);
  expect(await isWaiting(page)).toBe(false);
  expect(await saved()).toEqual(before);
});

test("an update never interrupts a session, here or in another window", async ({ page, context, baseURL }) => {
  await installed(page);
  await page.goto("./#/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Today's session");
  const press = presser(page, "keyboard", false);
  await page.keyboard.press("Enter");
  await answer(page, press, 3);
  const at = await position(page);
  const before = await stored(page);
  await mark(page);
  await publish(page, baseURL!);
  await page.waitForTimeout(500);
  await expect(page.getByRole("button", { name: UPDATE })).toHaveCount(0);
  expect(await marked(page)).toBe(true);
  expect(await position(page)).toEqual(at);

  // A second window can see the update, but can't switch to it while this one is in a session.
  const other = await context.newPage();
  await other.goto("./#/about");
  await other.getByRole("button", { name: UPDATE }).click();
  await expect(other.getByRole("button", { name: "Finish the session in your other window first" })).toBeVisible();
  expect(await marked(page)).toBe(true);
  expect(await position(page)).toEqual(at);
  await other.close();

  // Leaving the session shows the message, and the session carries on from the same card afterwards.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: UPDATE }).click();
  await expect.poll(() => marked(page)).toBe(false);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Carry on where you stopped");
  expect(await stored(page)).toEqual(before);
  await page.keyboard.press("Enter");
  expect(await position(page)).toEqual(at);
});

test("opening the app or coming back to it switches to a stored update", async ({ page, context, baseURL }) => {
  await installed(page);
  await expect(page.getByText("This is the newest version.")).toBeVisible();
  await publish(page, baseURL!);
  await expect(page.getByRole("button", { name: UPDATE })).toBeVisible();
  // A second window keeps the old version in charge, which used to make every later start open the old one.
  const other = await context.newPage();
  await other.goto("./#/about");
  await expect(other.getByText("This is the newest version.")).toBeVisible();
  expect(await isWaiting(other)).toBe(false);
  await other.close();
  await expect(page.getByRole("button", { name: UPDATE })).toHaveCount(0);

  // Coming back to an app that was left open.
  await page.waitForLoadState();
  await publish(page, baseURL!, "3");
  await expect(page.getByRole("button", { name: UPDATE })).toBeVisible();
  await mark(page);
  await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => marked(page)).toBe(false);
  await expect(page.getByText("This is the newest version.")).toBeVisible();
  expect(await isWaiting(page)).toBe(false);
});

test("About says when a newer version is out or can't be fetched yet", async ({ page }) => {
  await page.goto("./#/about");
  // Right on a first visit too, before the app has ever been opened again.
  await expect(page.getByText("This is the newest version.")).toBeVisible({ timeout: BODY_WAIT });
  await page.route("**/version.json?*", (r) => r.fulfill({ json: { version: "Version 999" } }));
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByText("A newer version is out")).toBeVisible();
  await page.unroute("**/version.json?*");
  await page.getByRole("button", { name: "Check for updates" }).click();
  await expect(page.getByText("This is the newest version.")).toBeVisible();
});
