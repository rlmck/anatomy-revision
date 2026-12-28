import { expect, type Locator } from "@playwright/test";
import { answer, cards, DAY, EVENING, importOld, oldProgress, open, position, presser, stored, tap, test, nameOnBack } from "./helpers";

test("one tap from opening the app to the first question", async ({ page, hasTouch }) => {
  await open(page);
  const start = page.getByRole("button", { name: "Start today's session" });
  await tap(start, hasTouch);
  await expect(page.getByRole("button", { name: "Show answer" })).toBeInViewport();
  expect(await position(page)).toEqual([1, expect.any(Number)]);
});

for (const how of ["touch", "keyboard"] as const)
  test(`a whole session by ${how}, then another ten minutes`, async ({ page, hasTouch }) => {
    await open(page);
    const press = presser(page, how, !!hasTouch);
    const go = async (name: string, key: string) => (how === "keyboard" ? page.keyboard.press(key) : page.getByRole("button", { name }).click());
    await go("Start today's session", "Enter");
    await answer(page, press);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");
    await expect(page.getByRole("heading", { name: "Worth another look" })).toBeVisible();
    await expect(page.locator(".list li:not(.done)")).toHaveCount(0);

    await go("Finish for today", "Escape");
    await expect(page.getByText("Come back tomorrow, or keep going if you like.")).toBeVisible();
    await go("Another 10 minutes", "Enter");
    expect((await position(page))[0]).toBe(1);
    await answer(page, press);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's another round done");
  });

test("the back of a flashcard doesn't just repeat the front", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  const seen = new Set<string>();
  for (let n = 0; n < 12 && seen.size < 2; n++) {
    const def = (await page.locator(".card.ask h1.def").count()) > 0;
    const front = (await page.getByRole("heading", { level: 1 }).textContent())!;
    await page.keyboard.press("Enter");
    await expect(page.locator(".card.answer")).toBeVisible();
    seen.add(def ? "definition" : "term");
    const card = cards.find((c) => (def ? c.definition : c.term) === front)!;
    // Whichever way round, the biggest words on the back are the answer and never what was on the front.
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(def ? card.term : card.definition);
    if (def) {
      await expect(page.locator(".answer .q")).not.toHaveText(card.definition);
      await expect(page.locator(".answer .asked")).toBeVisible();
    } else await expect(page.locator(".answer .name b")).toHaveText(card.term);
    await page.keyboard.press("2");
    await expect(page.locator(".card.ask")).toBeVisible();
  }
  expect(seen.size).toBe(2);
});
for (const how of ["touch", "keyboard"] as const)
  test(`a card turns back over by ${how}, as often as wanted, and nothing is saved until it's rated`, async ({ page, hasTouch }) => {
    await open(page);
    await page.keyboard.press("Enter");
    const h1 = page.getByRole("heading", { level: 1 });
    const front = (await h1.textContent())!;
    const press = presser(page, how, !!hasTouch);
    const back = page.getByRole("button", { name: "Turn the card back over" });
    await expect(back).toHaveCount(0);
    for (let i = 0; i < 2; i++) {
      await press("show");
      await expect(page.locator(".card.answer")).toBeVisible();
      await expect(back).toBeInViewport({ ratio: 1 });
      await (how === "keyboard" ? page.keyboard.press("Space") : tap(back, hasTouch));
      await expect(page.locator(".card.ask")).toBeVisible();
      await expect(h1).toHaveText(front);
      await expect(h1).toBeFocused();
      await expect(page.locator(".rate")).toHaveCount(0);
      expect(await position(page)).toEqual([1, expect.any(Number)]);
    }
    expect((await stored(page)).cards).toEqual([]);
    await press("show");
    await press("knew");
    await expect(page.locator(".count")).toHaveText(/^2 of/);
  });

test("tapping the card turns it over and back, but not twice at once, nor from something on it", async ({ page, hasTouch }) => {
  await open(page);
  await page.keyboard.press("Enter");
  const hit = async (l: Locator) => {
    const b = (await l.boundingBox())!;
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  };
  const face = page.locator(".face");
  await face.waitFor();
  await page.waitForTimeout(500);
  // A double tap only turns it once.
  await hit(face);
  await hit(face);
  await page.waitForTimeout(500);
  await expect(page.locator(".card.answer")).toBeVisible();
  const flag = page.getByRole("button", { name: "Flag this card" });
  await flag.scrollIntoViewIfNeeded();
  await hit(flag);
  await expect(page.getByRole("button", { name: "Flagged" })).toBeVisible();
  await expect(page.locator(".card.answer")).toBeVisible();
  await page.waitForTimeout(500);
  await hit(page.locator(".answer .art"));
  await expect(page.locator(".card.ask")).toBeVisible();
});

test("an interrupted session carries on from the same card", async ({ page, context }) => {
  await open(page);
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false), 5);
  const question = await page.getByRole("heading", { level: 1 }).textContent();
  await page.close();

  const again = await context.newPage();
  await open(again, EVENING + 3_600_000);
  await expect(again.getByRole("heading", { level: 1 })).toHaveText("Carry on where you stopped");
  await expect(again.getByText(/You're on 5 of \d+/)).toBeVisible();
  await again.getByRole("button", { name: "Carry on" }).click();
  await expect(again.getByRole("heading", { level: 1 })).toHaveText(question!);
  expect((await position(again))[0]).toBe(5);
});

test("closing the app on an answered quiz question doesn't let it be answered twice", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  const press = presser(page, "keyboard", false);
  const [, total] = await position(page);
  // The quiz comes before the game and the case.
  await answer(page, press, total - 5);
  await press("option");
  const verdict = await page.locator(".verdict h2").textContent();
  await page.reload();
  await expect(page.locator(".verdict h2")).toHaveText(verdict!);
  await expect(page.locator(".opts button:enabled")).toHaveCount(0);
  await press("next");
  expect((await position(page))[0]).toBe(total - 4);
});

test("the phone's back button leaves a session without losing it", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false), 3);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Carry on" })).toBeVisible();
  await page.goForward();
  expect((await position(page))[0]).toBe(3);
});

test("a session left overnight gives way to a fresh one", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false), 6);
  await page.keyboard.press("Escape");
  await page.clock.setSystemTime(EVENING + DAY);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Today's session");
  await expect(page.locator(".list")).toContainText("review");
});

test("200 waiting reviews show the daily cap and not a word about it", async ({ page }) => {
  await open(page);
  await importOld(page, oldProgress(cards.slice(0, 200).map((c) => c.id), EVENING - 30 * DAY));
  await expect(page.getByText("Brought in 200 cards.")).toBeVisible();
  await page.getByRole("link", { name: "Today" }).click();
  await expect(page.locator(".list")).toContainText(/\b(1[5-9]|[23]\d|40) reviews/);
  await expect(page.locator(".list")).toContainText("1 game");
  await expect(page.locator(".list")).toContainText("1 case");
  // The cards missed are listed at the end in their own words, such as "the area behind the knee", so they're left out.
  const said = () => page.evaluate(() => document.querySelector<HTMLElement>(".missed")?.innerText ?? "");
  const quiet = async () => expect((await page.locator("body").innerText()).replace(await said(), "")).not.toMatch(/overdue|behind|backlog|catch up|waiting|\bdue\b|late\b|streak|200 rev/i);
  await quiet();
  await page.keyboard.press("Enter");
  expect((await position(page))[1]).toBeLessThanOrEqual(68);
  await answer(page, presser(page, "keyboard", false));
  await quiet();
});

for (const [date, expected] of [
  ["2026-12-31", /11 days to 11 January/],
  ["2027-01-10", /1 day to 11 January/],
  ["2027-01-11", null],
  ["2027-03-01", null],
] as const)
  test(`the pace on ${date}`, async ({ page }) => {
    await open(page, new Date(`${date}T19:00:00Z`).getTime());
    if (expected) await expect(page.locator(".course")).toHaveText(expected);
    else await expect(page.locator(".course")).not.toContainText(/January|\d+ days?/);
    await expect(page.getByRole("button", { name: "Start today's session" })).toBeVisible();
    await expect(page.locator(".list")).toContainText("new card");
  });

test("a card can be flagged from its answer and is listed on Progress", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  const term = await nameOnBack(page);
  await page.keyboard.press("f");
  await expect(page.getByRole("button", { name: /Flagged/ })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.goto("./#/progress");
  await expect(page.locator(".flagged li")).toContainText(term);
  await page.getByRole("button", { name: `Remove the flag from ${term}` }).click();
  await expect(page.locator(".flagged li")).toHaveCount(0);
});

test("text that isn't progress changes nothing", async ({ page }) => {
  await open(page);
  await importOld(page, '{"hello": 1}');
  await expect(page.getByText("That isn't a progress file, so nothing has changed.")).toBeVisible();
});

test("says so when the browser won't save, and still runs a session", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { value: { open: () => { throw new Error("blocked"); } } }));
  await open(page);
  await expect(page.getByRole("alert")).toContainText("isn't saving progress");
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false), 3);
});
