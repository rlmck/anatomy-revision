import { expect, type Page } from "@playwright/test";
import { answer, BODY_WAIT, cards, cases, colourIn, DAY, decide, EVENING, importOld, oldProgress, play, presser, stored, test } from "./helpers";

test("works with the network off after one visit", async ({ page, context }) => {
  test.setTimeout(test.info().timeout * 4); // every case, picture by picture
  await page.goto("./#/about");
  await expect(page.getByText("Ready to use with no signal.")).toBeVisible({ timeout: BODY_WAIT }); // 350 files to save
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
  await page.getByRole("link", { name: "Practise" }).click();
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
    await page.locator(".case-list button", { hasText: name }).click();
    const press = presser(page, "keyboard", false);
    while (!(await page.locator(".summing-up").count())) {
      await decide(page, press);
      await drawn();
      await press("next");
      await expect(page.locator(".case.answered:not(.summing-up)")).toHaveCount(0);
    }
  }
  await page.goto("./#/games");
  await page.keyboard.press("1");
  await play(page, "keyboard", false);
  await drawn();
  await page.goto("./#/viva");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(page.locator(".sheet")).toBeVisible();
});

/** Installed and running from the stored copy, as on every visit after the first. */
async function installed(page: Page) {
  await page.goto("./#/about");
  await expect(page.getByText("Ready to use with no signal.")).toBeVisible({ timeout: BODY_WAIT }); // 350 files to save
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test.describe(() => {
  test.use({ expected: /ERR_FAILED|ERR_INTERNET_DISCONNECTED/ });
  test("guides and Label it work offline before the atlas has ever been opened", async ({ page, context }) => {
  await installed(page);
  await context.setOffline(true);
  await page.goto("./#/guide/shoulder");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shoulder");
  await page.keyboard.press("l");
  await expect(page.locator(".label-it canvas")).toBeVisible();
  await expect.poll(() => colourIn(page, ".label-it canvas")).toBeGreaterThan(30);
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

test("old progress comes in, and an app update keeps it", async ({ page, context, baseURL }) => {
  await page.goto("./#/about");
  await expect(page.getByText("Ready to use with no signal.")).toBeVisible({ timeout: BODY_WAIT }); // 350 files to save
  await page.reload(); // from here the installed version is running, as it is on every visit after the first
  const ids = cards.slice(0, 60).map((c) => c.id);
  await importOld(page, oldProgress(ids, EVENING + 2 * DAY));
  await expect(page.getByText("Brought in 60 cards.")).toBeVisible();
  const saved = async () => (await stored(page)).cards;
  const before = await saved();
  expect(before).toHaveLength(60);

  await page.evaluate(() => ((window as unknown as { old: boolean }).old = true));
  await context.addCookies([{ name: "release", value: "2", url: baseURL! }]);
  // The new version downloads while About is open, and must wait until Today is showing.
  await page.evaluate(async () => {
    const reg = (await navigator.serviceWorker.getRegistration())!;
    await reg.update();
    while (!reg.waiting) await new Promise((r) => setTimeout(r, 50));
  });
  expect(await page.evaluate(() => (window as unknown as { old?: boolean }).old)).toBe(true);
  await page.getByRole("link", { name: "Today" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { old?: boolean }).old).catch(() => true)).toBeUndefined();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting ?? null)).toBeNull();
  expect(await saved()).toEqual(before);
});
