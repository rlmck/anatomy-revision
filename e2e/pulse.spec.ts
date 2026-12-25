import { expect, type Page } from "@playwright/test";
import { EVENING, open, stored, tap, test } from "./helpers";
import { cards } from "./helpers";

const DAY_AFTER = EVENING + 2 * 86_400_000;
const link = /#\/pulse\/(\S+)\/([0-9a-z]+)$/;
const names = (page: Page) => page.locator(".names button");
const score = (page: Page) => page.locator(".pulse-top .score");

/** Opens the day's go and starts it, up to the first picture. */
async function begin(page: Page, at = DAY_AFTER) {
  await open(page, at);
  await page.goto("./#/pulse");
  await page.getByRole("button", { name: "Start the clock" }).click();
  await expect(page.locator(".count-in")).toBeVisible();
  await page.clock.runFor(3100);
  await expect(page.locator(".count-in")).toHaveCount(0);
}
/** The name of what's lit, found from its picture as a person would, and not from anything on the page that gives it away. */
async function answers(page: Page) {
  const plates = JSON.parse(await (await import("node:fs/promises")).readFile("src/plates.json", "utf8")) as Record<string, { f: string }>;
  const src = await page.locator(".look .lit:not([hidden]) img").getAttribute("src");
  const options = (await names(page).locator("> span:not(.sr)").allTextContents()).map((t) => t.trim());
  const right = options.findIndex((t) => cards.some((c) => c.term === t && src!.endsWith(plates[c.id]?.f ?? "?")));
  return { right, wrong: (right + 1) % 4 };
}

for (const how of ["touch", "keyboard"] as const)
  test(`one go a day, played by ${how}, and the score opens on another device`, async ({ page, browser, baseURL, hasTouch }) => {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    // The way it's sent on a phone can't be driven from here, so it's copied instead.
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
    await begin(page);
    const say = async (kind: "right" | "wrong") => {
      const i = (await answers(page))[kind];
      if (how === "keyboard") await page.keyboard.press(String(i + 1));
      else await tap(names(page).nth(i), hasTouch);
      await expect(page.locator(kind === "right" ? ".names .is-right" : ".names .is-wrong")).toBeVisible();
      await page.clock.runFor(kind === "right" ? 500 : 2100);
      await expect(page.locator(".names .is-right")).toHaveCount(0);
    };
    await say("right");
    await say("right");
    await say("wrong");
    await say("right");
    await expect(score(page)).toContainText("3");

    // Leaving doesn't stop the clock or give another go.
    await page.reload();
    await expect(score(page)).toContainText("3");
    await page.clock.runFor(62_000);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("3 beats");
    await expect(page.locator(".again li")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Start the clock" })).toHaveCount(0);
    expect((await stored(page)).cards).toHaveLength(0);

    await page.getByRole("button", { name: "Send your score" }).click();
    await expect(page.getByText("Copied.")).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("Pulse, 25 December: 3 beats in a minute\n❤️❤️💔❤️\n");
    const [, day, code] = text.match(link)!;

    // Their own link isn't somebody else's score.
    await page.goto(`./#/pulse/${day}/${code}`);
    await expect(page).toHaveURL(/#\/pulse$/);
    await expect(page.getByText("Them")).toHaveCount(0);

    const other = await browser.newContext({ baseURL: baseURL!, timezoneId: "Europe/London", locale: "en-GB" });
    const theirs = await other.newPage();
    await theirs.clock.install({ time: DAY_AFTER });
    await theirs.goto(`./#/pulse/${day}/${code}`);
    await expect(theirs.getByRole("heading", { name: "3 beats to beat" })).toBeVisible();
    await theirs.getByRole("button", { name: "Start the clock" }).click();
    await theirs.clock.runFor(3100);
    await expect(theirs.locator(".count-in")).toHaveCount(0);
    await theirs.clock.runFor(62_000);
    await expect(theirs.getByRole("heading", { name: "0 beats" })).toBeVisible();
    await expect(theirs.getByText("They're 3 ahead today.")).toBeVisible();
    await other.close();
  });

test("a new day brings new pictures, and a spoilt link says so", async ({ page }) => {
  await begin(page);
  await page.clock.runFor(62_000);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("0 beats");
  await page.goto("./#/pulse/2026-12-25/abc");
  await expect(page.getByText("That score couldn't be read.")).toBeVisible();
  await page.clock.setFixedTime(DAY_AFTER + 86_400_000);
  await page.reload();
  await expect(page.getByRole("button", { name: "Start the clock" })).toBeEnabled();
  await expect(page.getByText("Saturday 26 December")).toBeVisible();
});

test("there's a way out before, during and after, and the clock doesn't wait", async ({ page, hasTouch }) => {
  const h1 = page.getByRole("heading", { level: 1 });
  await open(page, DAY_AFTER);
  await page.goto("./#/pulse");
  await tap(page.getByRole("link", { name: "Back to Practice" }), hasTouch);
  await expect(h1).toHaveText("Practice");
  await begin(page);
  await page.getByRole("button", { name: /^Leave/ }).click();
  await expect(h1).toHaveText("Practice");
  await expect(page.locator(".pulse-door")).toContainText("The clock's still going");
  await tap(page.locator(".pulse-door"), hasTouch);
  await expect(names(page)).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(h1).toHaveText("Practice");
  await page.clock.runFor(62_000);
  await page.keyboard.press("d");
  await expect(h1).toHaveText("0 beats");
  await tap(page.getByRole("link", { name: "Back to Practice" }), hasTouch);
  await expect(page.locator(".pulse-door")).toContainText("Today: 0 beats");
});

test("opens from Practice, by tap and by key", async ({ page, hasTouch }) => {
  await open(page);
  await page.goto("./#/practice");
  await tap(page.locator(".pulse-door"), hasTouch);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pulse");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Practice");
  await page.keyboard.press("d");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pulse");
});
