import { expect } from "@playwright/test";
import { open, test } from "./helpers";

test("a memory aid waits to be asked for, and a card without one has no button", async ({ page }) => {
  await open(page);
  await page.goto("./#/guide/shoulder/msk:rotator-cuff");
  const sheet = page.locator(".card-sheet");
  await expect(sheet.getByRole("heading", { name: "Rotator cuff" })).toBeVisible();
  await expect(sheet.getByText("SITS")).toHaveCount(0);
  await sheet.getByRole("button", { name: "Show memory aid" }).click();
  await expect(sheet.getByText("SITS")).toBeVisible();
  await page.keyboard.press("m");
  await expect(sheet.getByText("SITS")).toHaveCount(0);
  await page.keyboard.press("m");
  await expect(sheet.getByText("SITS")).toBeVisible();
  // The next card starts with its own put away.
  await sheet.getByRole("button", { name: "Next card" }).click();
  await expect(sheet.getByRole("heading", { name: "Rotator cuff" })).toHaveCount(0);
  await expect(sheet.locator(".saying")).toHaveCount(0);

  await page.goto("./#/guide/tissue/msk:tendon");
  await expect(sheet.getByRole("heading", { name: "Tendon" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: /memory aid/ })).toHaveCount(0);
});
