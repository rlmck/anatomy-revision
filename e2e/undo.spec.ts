import { expect, type Page } from "@playwright/test";
import { answer, cards, DAY, decide, EVENING, importOld, open, position, presser, progressFile, stored, tap, test } from "./helpers";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const byId = (list: { id: string }[]) => [...list].sort((a, b) => a.id.localeCompare(b.id));
const undo = (page: Page) => page.getByRole("button", { name: "Undo" });
/** Everything saved about the cards and where the session is, to compare before and after. */
const state = async (page: Page) => {
  const s = await stored(page);
  return { cards: byId(s.cards), pos: s.session?.pos, steps: s.session?.steps };
};

for (const how of ["touch", "keyboard"] as const)
  test(`a slip on a flashcard is taken back by ${how}, for a new card and an old one`, async ({ page, hasTouch }) => {
    await open(page);
    const press = presser(page, how, !!hasTouch);
    const back = () => (how === "keyboard" ? page.keyboard.press("z") : tap(undo(page), hasTouch));
    await importOld(page, progressFile(cards.filter((c) => c.topic === "knee").slice(0, 2), EVENING - 80 * DAY));
    await page.getByRole("link", { name: "Today" }).click();
    await page.getByRole("button", { name: /^Start today/ }).click();
    await expect(undo(page)).toHaveCount(0);
    for (const n of [1, 3]) {
      while ((await position(page))[0] < n) {
        await press("show");
        await press("knew");
      }
      const word = await h1(page).textContent();
      const before = await state(page);
      await press("show");
      await press("missed");
      await expect(page.locator(".count")).toHaveText(new RegExp(`^${n + 1} of`));
      expect(await state(page)).not.toEqual(before);
      await back();
      await expect(page.locator(".count")).toHaveText(new RegExp(`^${n} of`));
      // Exactly as it was, and with the answer up so that one tap puts it right.
      await expect.poll(() => state(page)).toEqual(before);
      await expect(page.locator(".rate")).toBeVisible();
      await expect(page.locator("main")).toContainText(word!);
      await expect(h1(page)).toBeFocused();
      await expect(undo(page)).toHaveCount(0);
      await press("knew");
      await expect(page.locator(".count")).toHaveText(new RegExp(`^${n + 1} of`));
    }
  });

test("an answer to a quiz question or a case can be taken back before and after moving on", async ({ page }) => {
  await open(page);
  await importOld(page, progressFile(cards.slice(0, 40), EVENING));
  // Going to an address returns before the screen has changed, and a key pressed in that gap belongs to the old one.
  await page.goto("./#/practice");
  await expect(h1(page)).toHaveText("Practice");
  await page.keyboard.press("q");
  await expect(page.locator(".quiz")).toBeVisible();
  const all = async () => byId((await stored(page)).cards);
  const before = await all();
  const q = await h1(page).textContent();
  await page.keyboard.press("1");
  await expect(page.locator(".verdict h2")).toBeVisible();
  await page.keyboard.press("Control+z");
  await expect(page.locator(".verdict h2")).toHaveCount(0);
  await expect.poll(all).toEqual(before);
  await page.keyboard.press("2");
  await page.keyboard.press("Enter");
  await expect(page.locator(".count")).toHaveText("2 of 12");
  await page.keyboard.press("z");
  await expect(h1(page)).toHaveText(q!);
  await expect.poll(all).toEqual(before);

  await page.goto("./#/cases");
  await expect(h1(page)).toHaveText("Patient cases");
  await page.keyboard.press("Enter");
  const press = presser(page, "keyboard", false);
  await decide(page, press);
  await undo(page).click();
  await expect(page.locator(".case .verdict h2")).toHaveCount(0);
  await expect.poll(all).toEqual(before);
});

test("an answer near the end can be taken back and stays so after a restart, but a finished session has no Undo", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "Flashcards" }).check({ force: true });
  await page.keyboard.press("Enter");
  const press = presser(page, "keyboard", false);
  const [, total] = await position(page);
  await answer(page, press, total - 1);
  const before = await state(page);
  await press("show");
  await press("knew");
  await expect(page.locator(".count")).toHaveText(`${total} of ${total}`);
  await undo(page).click();
  await expect(page.locator(".count")).toHaveText(`${total - 1} of ${total}`);
  await expect.poll(() => state(page)).toEqual(before);
  await page.reload();
  await expect(page.locator(".count")).toHaveText(`${total - 1} of ${total}`);
  // There's nothing left to take back once the app has been closed.
  await expect(undo(page)).toHaveCount(0);
  for (let i = 0; i < 2; i++) {
    await press("show");
    await press("knew");
  }
  await expect(h1(page)).toHaveText("That's today done");
  await expect(undo(page)).toHaveCount(0);
  await page.keyboard.press("z");
  await expect(h1(page)).toHaveText("That's today done");
});

test("a round started straight after taking an answer back begins with its answer covered", async ({ page }) => {
  await open(page);
  for (const start of ["Enter", "Enter"]) {
    await page.goto("./#/viva");
    await expect(page.getByRole("button", { name: /^Start/ })).toBeVisible();
    await page.keyboard.press(start);
    await expect(page.locator(".viva")).toBeVisible();
    await expect(page.locator(".viva.lifted")).toHaveCount(0);
    await page.keyboard.press("Space");
    await page.keyboard.press("2");
    await expect(page.locator(".count")).toHaveText("2 of 6");
    await page.keyboard.press("z");
    await expect(page.locator(".viva.lifted")).toBeVisible();
  }
});
