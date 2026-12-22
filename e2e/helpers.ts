import { readFileSync } from "node:fs";
import { expect, type Page, test as base } from "@playwright/test";

export const cards = JSON.parse(readFileSync("content/cards.json", "utf8")) as { id: string; term: string; definition: string; rank: number }[];
export const DAY = 86_400_000;
/** 7 pm on a study evening before the course starts. */
export const EVENING = new Date("2026-12-23T19:00:00Z").getTime();

/** Every test fails if the page logs an error, whatever else it was checking. */
export const test = base.extend<{ quiet: void }>({
  quiet: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export async function open(page: Page, at = EVENING) {
  await page.clock.install({ time: at });
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

export const position = async (page: Page) => (await page.locator(".count").textContent())!.split(" of ").map(Number) as [number, number];

/** What the old app would have saved for these cards. */
export const oldProgress = (ids: string[], due: number, box = 2) =>
  JSON.stringify({ mode: "flash", prog: Object.fromEntries(ids.map((id) => [id, { box, due, seen: 4, right: 3, wrong: 1 }])), flags: ids.slice(0, 1) });

export async function importOld(page: Page, text: string) {
  await page.getByRole("link", { name: "About" }).click();
  await page.getByLabel("Or paste it here").fill(text);
  await page.getByRole("button", { name: "Bring it in" }).click();
}

type Press = (name: "show" | "knew" | "missed" | "next" | "option") => Promise<void>;

/** Answers by touch or by keyboard, using only that. */
export function presser(page: Page, how: "touch" | "keyboard", hasTouch: boolean): Press {
  if (how === "keyboard") {
    const keys = { show: "Space", knew: "2", missed: "1", next: "Enter", option: "2" };
    return (name) => page.keyboard.press(keys[name]);
  }
  const find = {
    show: page.getByRole("button", { name: "Show answer" }),
    knew: page.getByRole("button", { name: "Knew it" }),
    missed: page.getByRole("button", { name: "Didn't know" }),
    next: page.getByRole("button", { name: /Next question|Finish/ }),
    option: page.locator(".opts button").nth(1),
  };
  return (name) => (hasTouch ? find[name].tap() : find[name].click());
}

/** Works through the session until it ends, or until `stopAt`. */
export async function answer(page: Page, press: Press, stopAt = Infinity) {
  for (;;) {
    const [n, total] = await position(page);
    if (n >= stopAt) return;
    if (await page.locator(".quiz").count()) {
      await press("option");
      await expect(page.locator(".verdict h2")).toBeVisible();
      await press("next");
    } else {
      await press("show");
      await expect(page.locator(".rate")).toBeVisible();
      await press(n % 4 === 0 ? "missed" : "knew");
    }
    if (n === total) return;
    await expect(page.locator(".count")).toHaveText(new RegExp(`^${n + 1} of`));
  }
}
