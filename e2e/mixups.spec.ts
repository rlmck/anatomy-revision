import { expect, type Page } from "@playwright/test";
import { cards, DAY, EVENING, importOld, open, position, progressFile, stored, tap, test } from "./helpers";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

for (const how of ["touch", "keyboard"] as const)
  test(`a round of Mix-ups by ${how}`, async ({ page, hasTouch }) => {
    await open(page);
    await page.goto("./#/practice");
    await expect(h1(page)).toHaveText("Practice");
    const hit = async (name: string | RegExp, key: string) => {
      if (how === "keyboard") return page.keyboard.press(key);
      const b = page.getByRole("button", { name });
      await tap(b, hasTouch);
    };
    await hit(/^Mix-ups/, "x");
    let right = 0;
    for (let n = 1; n <= 8; n++) {
      expect(await position(page)).toEqual([n, 8]);
      if (n <= 4) {
        await expect(page.locator(".beside section")).toHaveCount(2);
        await expect(page.locator(".differs p")).not.toBeEmpty();
        await hit(/^Cover them/, "Space");
      }
      // Nothing that tells them apart is left on the page while it's being asked.
      await expect(page.locator(".which button")).toHaveCount(2);
      await expect(page.locator(".beside, .differs")).toHaveCount(0);
      await expect(h1(page)).toBeFocused();
      if (n === 3) {
        // Closed halfway through, it carries on from the same pair.
        await page.reload();
        await expect(page.locator(".count")).toHaveText("3 of 8");
        await hit(/^Cover them/, "Space");
      }
      if (how === "keyboard") await page.keyboard.press(n % 2 ? "1" : "ArrowRight");
      else await tap(page.locator(".which button").nth((n + 1) % 2), hasTouch);
      await expect(page.locator(".verdict h2")).toBeVisible();
      right += await page.locator(".verdict .yes").count();
      await hit(/^(Next|Finish)/, "Enter");
    }
    await expect(h1(page)).toHaveText(`${right} of 8 right`);
    // It never starts a card that hasn't been met.
    expect((await stored(page)).cards).toHaveLength(0);
  });

test("a pair mixed up in a quiz is the first one shown, and taking that answer back forgets it", async ({ page }) => {
  await open(page);
  await importOld(page, progressFile(cards.filter((c) => c.topic === "movement"), EVENING, { due: EVENING + 9 * DAY }));
  const wrong = async () => {
    // Only movements, because a plane mixed up with an axis is never shown: their definitions name them.
    await page.goto("./#/guide/movement");
    await expect(h1(page)).toHaveText("Movements");
    await page.keyboard.press("q");
    await expect(page.locator(".quiz")).toBeVisible();
    // Whichever is wrong: the names on screen say which pair it was.
    for (;;) {
      await page.keyboard.press("1");
      await expect(page.locator(".verdict h2")).toBeVisible();
      if (await page.locator(".opts .is-wrong").count()) return;
      await page.keyboard.press("Enter");
      await expect(page.locator(".verdict h2")).toHaveCount(0);
    }
  };
  const mixed = () =>
    page.evaluate(
      () =>
        new Promise<Record<string, { n: number }>>((done) => {
          const o = indexedDB.open("anatomy-revision");
          o.onsuccess = () => {
            const g = o.result.transaction("kv").objectStore("kv").get("mixed");
            g.onsuccess = () => (o.result.close(), done(g.result ?? {}));
          };
        }),
    );
  await wrong();
  await expect.poll(async () => Object.keys(await mixed()).length).toBe(1);
  await page.keyboard.press("z");
  await expect.poll(async () => Object.keys(await mixed()).length).toBe(0);
  await page.goto("./#/practice");
  await wrong();
  await expect.poll(async () => Object.keys(await mixed()).length).toBe(1);
  const names = Object.keys(await mixed())[0]!.split("|").map((id) => cards.find((c) => c.id === id)!.term);
  await page.goto("./#/practice");
  await page.keyboard.press("x");
  for (const name of names) await expect(page.locator(".beside")).toContainText(name);
});
