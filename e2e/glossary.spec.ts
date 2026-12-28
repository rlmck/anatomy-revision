import { expect } from "@playwright/test";
import { open, subject, tap, test } from "./helpers";

test("a word is found by its kind, by typing and from the main search", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Guides" }).click();
  await page.getByRole("link", { name: "Glossary" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Glossary");
  const word = (name: string) => page.locator(".meanings li").filter({ has: page.getByRole("heading", { name: new RegExp(`^${name}`) }) });
  await expect(word("Malleolus")).toContainText("each side of the ankle");
  await page.getByRole("radio", { name: "Hollows" }).check({ force: true });
  await expect(word("Fossa")).toContainText("plural fossae");
  await expect(word("Malleolus")).toHaveCount(0);

  const field = page.getByRole("textbox", { name: "Find a word" });
  await field.fill("valgus");
  await expect(word("Valgus force")).toBeVisible();
  await expect(word("Fossa")).toHaveCount(0);
  await field.fill("zzzz");
  await expect(page.getByRole("heading", { name: "Nothing found" })).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(word("Fossa")).toBeVisible();

  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("combobox").fill("trabecula");
  await page.getByRole("option", { name: /^Trabecula/ }).click();
  await expect(word("Trabecula")).toBeInViewport();
  await expect(page.locator(".meanings .on")).toHaveCount(1);
});

test("a card opens from its word, and closing it goes back to the same place", async ({ page, hasTouch }) => {
  await page.goto("./#/glossary/bumps");
  const link = page.getByRole("button", { name: "greater tubercle" });
  await tap(link, hasTouch);
  await expect(page.getByRole("dialog", { name: "Greater tubercle" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(link).toBeFocused();
  await expect(page).toHaveURL(/#\/glossary\/bumps$/);
});

test("a word in a guide says what it means, and leads to the glossary and back", async ({ page, hasTouch }) => {
  await page.goto("./#/guide/lowerbone");
  const word = page.getByRole("button", { name: "tuberosity", exact: true });
  await word.scrollIntoViewIfNeeded();
  await tap(word, hasTouch);
  const meaning = page.locator(".looked:popover-open");
  await expect(meaning).toContainText("raised area on a bone");
  const at = await page.evaluate(() => document.getElementById("app")!.scrollTop);
  // Escape shuts the meaning, and only then leaves the guide.
  await page.keyboard.press("Escape");
  await expect(meaning).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pelvis and lower limb bones");
  await tap(word, hasTouch);
  await tap(meaning.getByRole("link", { name: "Open the glossary" }), hasTouch);
  await expect(page.locator(".meanings .on")).toContainText("Tuberosity");
  await expect(page.locator(".meanings .on")).toBeInViewport();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pelvis and lower limb bones");
  await expect.poll(() => page.evaluate(() => document.getElementById("app")!.scrollTop)).toBe(at);
});

test("no word can be looked up before the question is answered", async ({ page, hasTouch }) => {
  test.slow();
  await open(page);
  await subject(page, "Musculoskeletal");
  await page.getByRole("button", { name: /^Flashcards/ }).click();
  for (let n = 0, seen = 0; n < 30 && !seen; n++) {
    await expect(page.getByRole("button", { name: "Show answer" })).toBeVisible();
    await expect(page.locator(".word-look")).toHaveCount(0);
    await tap(page.getByRole("button", { name: "Show answer" }), hasTouch);
    await expect(page.locator(".rate")).toBeVisible();
    seen = await page.locator(".word-look").count();
    if (seen) {
      await tap(page.locator(".word-look").first(), hasTouch);
      await expect(page.locator(".looked:popover-open")).toBeVisible();
      await expect(page.locator(".looked:popover-open a")).toHaveCount(0);
      // Tapping the meaning leaves it up. Tapping the card shuts it, and neither turns the card over.
      await tap(page.locator(".looked:popover-open .meant"), hasTouch);
      await page.waitForTimeout(450);
      await expect(page.locator(".looked:popover-open")).toBeVisible();
      const corner = (await page.locator(".face").boundingBox())!;
      const spot = [corner.x + 6, corner.y + corner.height / 2] as const;
      await (hasTouch ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
      await expect(page.locator(".looked:popover-open")).toHaveCount(0);
      await page.waitForTimeout(450);
      await expect(page.locator(".rate")).toBeVisible();
      await tap(page.locator(".word-look").first(), hasTouch);
      await expect(page.locator(".looked:popover-open")).toBeVisible();
      await page.keyboard.press("Escape");
      // Still on the same card.
      await expect(page.locator(".rate")).toBeVisible();
    }
    await tap(page.getByRole("button", { name: "Knew it" }), hasTouch);
  }
});
