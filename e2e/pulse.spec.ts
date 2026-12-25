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
  const src = await page.locator(".look .lit:not([hidden]) canvas").getAttribute("data-f");
  const options = (await names(page).locator("> span:not(.sr)").allTextContents()).map((t) => t.trim());
  const right = options.findIndex((t) => cards.some((c) => c.term === t && src === plates[c.id]?.f));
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
    await expect(page.locator(".again li")).toHaveCount(2);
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

/** Starts a go with the clock stopped, so that every moment in it can be chosen. */
async function still(page: Page) {
  await begin(page);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
}
const gone = (page: Page) => page.evaluate(() => new Promise<number>((done) => {
  const open = indexedDB.open("anatomy-revision");
  open.onsuccess = () => {
    const get = open.result.transaction("kv").objectStore("kv").get("pulse");
    get.onsuccess = () => {
      open.result.close();
      done(Date.now() - Object.values(get.result.days as Record<string, { at: number }>)[0]!.at);
    };
  };
}));
const picture = (page: Page) => page.locator(".look .lit:not([hidden]) canvas").getAttribute("data-f");
const press = async (page: Page, kind: "right" | "wrong") => page.keyboard.press(String((await answers(page))[kind] + 1));

test("a question nobody answered isn't marked when time runs out", async ({ page }) => {
  await still(page);
  await press(page, "right");
  await page.clock.runFor(400);
  const [was, h1] = [await picture(page), page.getByRole("heading", { level: 1 })];
  await page.clock.runFor(60_100 - (await gone(page)));
  await expect(h1).toHaveText("Time's up");
  expect(await picture(page)).toBe(was);
  await expect(page.locator(".names .is-right, .names .is-wrong")).toHaveCount(0);
  await press(page, "right");
  await expect(score(page)).toContainText("1");
  await page.clock.runFor(1200);
  await expect(h1).toHaveText("1 beat");
  await expect(page.getByText("Time ran out on this one")).toBeVisible();
});

for (const kind of ["right", "wrong"] as const)
  test(`a ${kind} answer in the last moment is shown as it's scored`, async ({ page }) => {
    await still(page);
    await page.clock.runFor(59_900 - (await gone(page)));
    await press(page, kind);
    const mark = page.locator(kind === "right" ? ".names .is-right" : ".names .is-wrong");
    await expect(mark).toHaveCount(1);
    await page.clock.runFor(300);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Time's up");
    await expect(mark).toHaveCount(1);
    await page.clock.runFor(1200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(kind === "right" ? "1 beat" : "0 beats");
    await expect(page.getByText("Time ran out on this one")).toHaveCount(0);
  });

test("every wait is the same, and tapping early or twice changes nothing", async ({ page }) => {
  await still(page);
  // Answers land at odd moments, as real ones do.
  for (const [kind, before, hold] of [["right", 137, 350], ["right", 191, 350], ["wrong", 263, 2000], ["right", 99, 350], ["wrong", 1, 2000]] as const) {
    await page.clock.runFor(before);
    const was = await picture(page);
    await press(page, kind);
    await expect(page.locator(".names .is-right")).toHaveCount(1);
    for (const k of ["1", "2", "3", "4"]) await page.keyboard.press(k);
    await page.clock.runFor(hold - 5);
    expect(await picture(page), "still up").toBe(was);
    await page.clock.runFor(10);
    expect(await picture(page), "gone on time").not.toBe(was);
    await expect(page.locator(".names .is-right")).toHaveCount(0);
  }
  await expect(score(page)).toContainText("3");
  // The next picture is on its canvas before it's needed.
  expect(await page.locator(".look canvas").evaluateAll((l) => l.slice(0, 2).map((c) => (c as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, 720, 600).data.some((v) => v > 0)))).toEqual([true, true]);
});
