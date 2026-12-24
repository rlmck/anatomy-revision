import { expect, type Page } from "@playwright/test";
import { cards, cases, EVENING, importOld, open, pickTopic, position, progressFile, subject, tap, test } from "./helpers";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const way = (page: Page, name: string) => page.locator(".ways li button", { hasText: name });
const line = (page: Page) => page.locator(".topic-line");
const decks = cases as unknown as { deck: string }[];

test("a subject narrows everything, there and on the pages it leads to", async ({ page }) => {
  await open(page);
  await subject(page, "Neuro");
  const neuro = decks.filter((c) => c.deck === "neuro").length;
  await expect(way(page, "Patient cases")).toContainText(`${neuro} to work out`);
  await way(page, "Patient cases").click();
  await expect(h1(page)).toHaveText("Patient cases");
  await expect(page.locator(".case-list button")).toHaveCount(neuro);
  await expect(page.getByRole("button", { name: /Next one for you/ })).toHaveCount(1);
  const pick = (name: string) => page.getByRole("radio", { name }).check({ force: true });
  await pick("Foundations");
  await expect(page.locator(".nothing")).toContainText("no cases in Foundations");
  await page.getByRole("button", { name: "Show everything" }).click();
  await expect(page.locator(".case-list button")).toHaveCount(cases.length);

  // Changing the subject there changes it here too.
  await pick("Cardiorespiratory");
  await page.getByRole("link", { name: "Back to Practice" }).click();
  await expect(h1(page)).toHaveText("Cardiorespiratory");
  await way(page, "Games").click();
  await expect(h1(page)).toHaveText("Games");
  expect(await page.locator(".game-list li").evaluateAll((l) => [...new Set(l.map((e) => (e as HTMLElement).dataset.deck))])).toEqual(["cardio"]);
  await page.keyboard.press("4");
  await expect(page.locator(".game.order")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.deck)).toBe("cardio");
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Games");
});

test("only what there is gets listed", async ({ page }) => {
  await open(page);
  await subject(page, "Foundations");
  await expect(way(page, "Mix-ups")).toBeVisible();
  await expect(way(page, "Patient cases")).toHaveCount(0);
  await subject(page, "A bit of everything");
  await expect(page.locator(".ways li")).toHaveCount(5);
});

test("the way back, by key, by button and by the browser", async ({ page, hasTouch }) => {
  await open(page);
  await subject(page, "Neuro");
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Practice");
  await page.keyboard.press("1");
  await expect(h1(page)).toHaveText("Musculoskeletal");
  await tap(page.getByRole("link", { name: "Back to all subjects" }), hasTouch);
  await expect(h1(page)).toHaveText("Practice");
  await page.goBack();
  await expect(h1(page)).toHaveText("Musculoskeletal");
  // A subject that isn't one leads to the board.
  await page.goto("./#/practice/feet");
  await expect(page.locator(".quarters")).toBeVisible();
});

test("topics can come from two subjects at once, and be cleared", async ({ page }) => {
  await open(page);
  await subject(page, "A bit of everything");
  await pickTopic(page, /^Knee/);
  await pickTopic(page, /^Reflexes/);
  const n = cards.filter((c) => c.topic === "knee" || c.topic === "reflex").length;
  await expect(line(page)).toContainText("Knee and Reflexes");
  await expect(line(page)).toContainText(`${n} cards`);
  await page.keyboard.press("c");
  expect(await position(page)).toEqual([1, 12]);
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("A bit of everything");
  await page.reload();
  await expect(line(page)).toContainText("Knee and Reflexes");
  await page.getByRole("button", { name: "Clear choices" }).click();
  await expect(line(page)).toContainText(`${cards.length} cards`);
});

test("choices stay with their subject, and another one starts afresh", async ({ page }) => {
  await open(page);
  await subject(page, "Musculoskeletal");
  await pickTopic(page, /^Knee/);
  await subject(page, "Musculoskeletal");
  await expect(line(page)).toContainText("Knee");
  await subject(page, "Neuro");
  await expect(line(page)).toContainText(`All ${new Set(cards.filter((c) => c.deck === "neuro").map((c) => c.topic)).size} topics`);
  // On the board nothing has been chosen, so its keys are about everything.
  await page.goto("./#/practice");
  await expect(h1(page)).toHaveText("Practice");
  await page.keyboard.press("g");
  await expect(page.getByRole("radio", { name: "Everything" })).toBeChecked();
});

test("New to me is only cards that haven't been met", async ({ page }) => {
  await open(page);
  const met = cards.filter((c) => c.topic === "knee");
  await importOld(page, progressFile(met.slice(1), EVENING));
  await subject(page, "Musculoskeletal");
  await page.getByRole("button", { name: "Choose cards" }).click();
  await page.getByRole("radio", { name: "New to me" }).check({ force: true });
  await page.getByRole("checkbox", { name: /^Knee/ }).check({ force: true });
  await page.getByRole("button", { name: "Use 1 card" }).click();
  await expect(line(page)).toContainText("New cards: Knee");
  await page.keyboard.press("q");
  await page.keyboard.press("1");
  await expect(page.locator(".verdict h2")).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.locator("main").getByRole("status")).toContainText("You've met every card here.");
});

test("the list of cards has the keyboard to itself, and gives it back", async ({ page }) => {
  await open(page);
  await subject(page, "Neuro");
  await page.getByRole("button", { name: "Choose cards" }).click();
  await expect(page.getByRole("dialog", { name: "Choose cards" })).toBeVisible();
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/neuro$/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(h1(page)).toHaveText("Neuro");
  await expect(page.getByRole("button", { name: "Choose cards" })).toBeFocused();
});
