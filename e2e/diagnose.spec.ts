import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { BODY_WAIT, open, tap, test } from "./helpers";

interface Cause { id: string; name: string; sub: string; what: { t: string }; gives: { t: string }[]; tests: { n: string; t: string }[]; now: { t: string }[]; rehab: { h: string; t: string }[]; time: { t: string }; climb?: { t: string }; seen: { t: string } }
const { causes } = JSON.parse(readFileSync("content/pain.json", "utf8")) as { causes: Cause[] };

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
/** Picks a place from the lists, as someone who can't tap the hand would. */
async function pick(page: Page, part: string, where: string) {
  await tap(page.getByRole("button", { name: /from a list/ }), false);
  await page.getByLabel("Which part?").selectOption(part);
  await page.getByLabel("Where on it?").selectOption(where);
  // It comes up where the last button was, so pressing it straight away would count as a double tap.
  await tap(page.getByRole("button", { name: "Choose this" }), false);
}

test("opens on the right hand, and a tap says what's under it", async ({ page, hasTouch }) => {
  test.slow();
  await open(page);
  await page.goto("./#/guides");
  await tap(page.getByRole("link", { name: /Sore hand or wrist/ }), hasTouch);
  await expect(heading(page)).toHaveText("Where does it hurt?");
  await expect(page.getByLabel("Right")).toBeChecked();
  const hand = page.locator(".hand3d");
  await expect(hand).toHaveClass(/live/, { timeout: BODY_WAIT });
  const box = (await hand.boundingBox())!;
  const at = [box.x + box.width / 2, box.y + box.height * 0.6] as const;
  if (hasTouch) await page.touchscreen.tap(...at);
  else await page.mouse.click(...at);
  await expect(page.getByText(/^Under here:/)).toBeVisible();
  const place = await heading(page).textContent();
  expect(place).toMatch(/palm|knuckle|base/i);
  // The left hand is the same place, the other way round.
  await page.locator(".side-switch label:first-of-type input").click({ force: true });
  await expect(page.getByLabel("Left")).toBeChecked();
  await expect(heading(page)).toHaveText(place!);
});

test("a pop on a crimp comes to a pulley, with how to get over it", async ({ page, hasTouch }) => {
  test.slow();
  await open(page);
  await page.goto("./#/diagnose");
  await pick(page, "Ring finger", "Base of the ring finger, palm side");
  await expect(heading(page)).toHaveText("Base of the ring finger, palm side");
  await tap(page.getByRole("button", { name: "This is the spot" }), hasTouch);
  await tap(page.getByRole("button", { name: "None of these" }), hasTouch);
  await tap(page.getByRole("button", { name: /A sudden pull/ }), hasTouch);
  await tap(page.getByRole("button", { name: /Bending it against something/ }), hasTouch);
  await tap(page.getByRole("button", { name: "Next" }), hasTouch);
  await page.getByRole("slider").fill("60");
  await expect(page.locator("output")).toHaveText("Half bent");
  await tap(page.getByRole("button", { name: "It hurts most here" }), hasTouch);
  await tap(page.getByRole("button", { name: /^Crimps/ }), hasTouch);
  await tap(page.getByRole("button", { name: /felt a pop/ }), hasTouch);
  await tap(page.getByRole("button", { name: "Next" }), hasTouch);
  await expect(heading(page)).toHaveText("What it might be");
  const first = page.locator(".likely a").first();
  await expect(first).toContainText("Pulley injury");
  await expect(first).toContainText("a pop");
  await tap(first, hasTouch);
  await expect(heading(page)).toHaveText("Pulley injury");
  await tap(page.getByRole("button", { name: "Get better" }), hasTouch);
  await expect(page.getByRole("heading", { name: "Building back up" })).toBeVisible();
  await page.goBack();
  await expect(heading(page)).toHaveText("What it might be");
});

test("a small niggle is told when to see a physio, not to go and see one", async ({ page, hasTouch }) => {
  await open(page);
  await page.goto("./#/diagnose");
  await pick(page, "Ring finger", "Base of the ring finger, palm side");
  await tap(page.getByRole("button", { name: "This is the spot" }), hasTouch);
  await tap(page.getByRole("button", { name: "None of these" }), hasTouch);
  await tap(page.getByRole("button", { name: /Bit by bit/ }), hasTouch);
  await tap(page.getByRole("button", { name: /Bending it against something/ }), hasTouch);
  await tap(page.getByRole("button", { name: "Next" }), hasTouch);
  await tap(page.getByRole("button", { name: "The same at every angle" }), hasTouch);
  await tap(page.getByRole("button", { name: /^Crimps/ }), hasTouch);
  await tap(page.getByRole("button", { name: "None of these" }), hasTouch);
  await expect(heading(page)).toHaveText("What it might be");
  await expect(page.getByText(/^Most hand and wrist pain settles/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "When to see a physio" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.locator(".likely")).not.toContainText(/seen|checked|today/);
  await tap(page.locator(".likely a").first(), hasTouch);
  await expect(page.getByRole("heading", { name: "When to see a physio" })).toBeVisible();
  await expect(page.locator(".flags, .urgent, .see-first")).toHaveCount(0);
});

test("an answer that can't wait stops everything", async ({ page, hasTouch }) => {
  await open(page);
  await page.goto("./#/diagnose");
  await pick(page, "Middle finger", "Middle joint of the middle finger, palm side");
  await tap(page.getByRole("button", { name: "This is the spot" }), hasTouch);
  await tap(page.getByRole("button", { name: /cold, white/ }), hasTouch);
  await tap(page.getByRole("button", { name: "Next" }), hasTouch);
  await expect(page.getByRole("alert")).toContainText("Get this seen today");
  await expect(page.getByRole("alert")).toContainText("A&E");
  await tap(page.getByRole("button", { name: "Change that answer" }), hasTouch);
  await expect(heading(page)).toHaveText("First, is any of this true?");
});

test("every cause says all it should, with its sources, and fits", async ({ page }) => {
  test.slow();
  await open(page);
  for (const c of causes) {
    await page.goto(`./#/diagnose/${c.id}`);
    await expect(heading(page)).toHaveText(c.name);
    for (const [tab, all] of [
      ["What it is", [c.what.t, ...c.gives.map((x) => x.t), c.seen.t]],
      ["Check it", c.tests.flatMap((x) => [x.n, x.t])],
      ["Get better", [...c.now.map((x) => x.t), ...c.rehab.flatMap((x) => [x.h, x.t]), c.time.t, ...(c.climb ? [c.climb.t] : [])]],
    ] as const) {
      await page.locator(".tabs button", { hasText: tab }).evaluate((b) => (b as HTMLButtonElement).click());
      const text = await page.locator(".told-of").innerText();
      for (const t of all) expect.soft(text, `${c.id}, ${tab}`).toContain(t);
      expect.soft(await page.locator(".source a").count(), `${c.id}, ${tab}`).toBeGreaterThan(0);
      expect.soft(await page.evaluate(() => [...document.querySelectorAll("#app *")].filter((e) => !e.closest(".sr, .top, .hand3d") && e.getBoundingClientRect().right > innerWidth + 1).length), `${c.id}, ${tab} runs off the side`).toBe(0);
    }
  }
});

test("search finds it by what hurts and by name", async ({ page }) => {
  await open(page);
  for (const [q, name] of [["sore wrist", "Sore hand or wrist?"], ["finger pain", "Sore hand or wrist?"], ["mallet finger", "Mallet finger"], ["pulley", "Pulley injury"]] as const) {
    await page.goto("./#/");
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByRole("combobox").fill(q);
    await expect(page.getByRole("option", { name: new RegExp(name.replace("?", "\\?")) }).first(), q).toBeVisible();
    await page.keyboard.press("Escape");
  }
});
