import { expect, type Page } from "@playwright/test";
import { cards, cases, EVENING, importOld, open, pickTopic, position, progressFile, test } from "./helpers";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const subject = (page: Page, name: string) => page.getByRole("radio", { name }).check({ force: true });
async function practice(page: Page) {
  await page.goto("./#/practice");
  await expect(h1(page)).toHaveText("Practice");
}

test("one choice of subject narrows everything, there and on the pages it leads to", async ({ page }) => {
  await open(page);
  await practice(page);
  const neuro = cases.filter((c) => (c as unknown as { deck: string }).deck === "neuro");
  await subject(page, "Neuro");
  await expect(page.getByRole("button", { name: /^Patient cases/ })).toContainText(`${neuro.length} to work out`);
  await page.getByRole("button", { name: /^Patient cases/ }).click();
  await expect(h1(page)).toHaveText("Patient cases");
  await expect(page.locator(".case-list button")).toHaveCount(neuro.length);
  await expect(page.getByRole("button", { name: /Next one for you/ })).toHaveCount(1);
  await subject(page, "Foundations");
  await expect(page.locator(".nothing")).toContainText("no cases in Foundations");
  await page.getByRole("button", { name: "Show everything" }).click();
  await expect(page.locator(".case-list button")).toHaveCount(cases.length);

  await subject(page, "Cardiorespiratory");
  await page.getByRole("link", { name: "Back to Practice" }).click();
  await expect(page.getByRole("radio", { name: "Cardiorespiratory" })).toBeChecked();
  await page.getByRole("button", { name: /^Sets and best scores/ }).click();
  await expect(h1(page)).toHaveText("Games");
  expect(await page.locator(".game-list li").evaluateAll((l) => [...new Set(l.map((e) => (e as HTMLElement).dataset.deck))])).toEqual(["cardio"]);
});

test("topics can come from two subjects at once, and be cleared", async ({ page }) => {
  await open(page);
  await practice(page);
  await pickTopic(page, /^Knee/);
  await pickTopic(page, /^Reflexes/);
  const n = cards.filter((c) => c.topic === "knee" || c.topic === "reflex").length;
  await expect(page.locator(".which-cards label").first()).toContainText(`All ${n}`);
  await expect(page.locator(".topic-line")).toContainText("Knee and Reflexes");
  await page.keyboard.press("c");
  expect(await position(page)).toEqual([1, 12]);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator(".topic-line")).toContainText("Knee and Reflexes");
  await page.getByRole("button", { name: "Clear topics" }).click();
  await expect(page.locator(".which-cards label").first()).toContainText(`All ${cards.length}`);
});

test("New is only cards that haven't been met", async ({ page }) => {
  await open(page);
  const met = cards.filter((c) => c.topic === "knee");
  await importOld(page, progressFile(met.slice(1), EVENING));
  await practice(page);
  await pickTopic(page, /^Knee/);
  await subject(page, "New");
  await expect(page.locator("main").getByRole("status")).toContainText("1 card in a round");
  await page.keyboard.press("q");
  await page.keyboard.press("1");
  await expect(page.locator(".verdict h2")).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.locator("main").getByRole("status")).toContainText("You've met every card here.");
});

test("a game starts in one tap from Practice, about what's chosen, and leads back there", async ({ page }) => {
  await open(page);
  await practice(page);
  await subject(page, "Cardiorespiratory");
  await page.getByRole("button", { name: /^In order/ }).click();
  await expect(page.locator(".game.order")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.deck)).toBe("cardio");
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Practice");
  // From the list of games, it leads back to the list.
  await page.keyboard.press("g");
  await expect(h1(page)).toHaveText("Games");
  await page.keyboard.press("4");
  await expect(page.locator(".game.order")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Games");
});

test("the list of topics has the keyboard to itself, and gives it back", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "on a laptop the topics are always in view");
  await open(page);
  await practice(page);
  await page.getByRole("button", { name: "Choose topics" }).click();
  await expect(page.getByRole("dialog", { name: "Choose topics" })).toBeVisible();
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/practice$/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Choose topics" })).toBeFocused();
});
