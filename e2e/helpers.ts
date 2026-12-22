import { readFileSync } from "node:fs";
import { expect, type Page, test as base } from "@playwright/test";

/** How long the 3D body may take to appear. Without a graphics chip, on GitHub, it takes much longer. */
export const BODY_WAIT = process.env.CI ? 60_000 : 20_000;

export const cards = JSON.parse(readFileSync("content/cards.json", "utf8")) as { id: string; deck: string; topic: string; term: string; definition: string; tier: string; rank?: number }[];
export const core = cards.filter((c) => c.tier === "core");
export const DAY = 86_400_000;
/** 7 pm on a study evening before the course starts. */
export const EVENING = new Date("2026-12-23T19:00:00Z").getTime();

/** Every test fails if the page logs an error, whatever else it was checking. */
export const test = base.extend<{ quiet: void; expected: RegExp | undefined }>({
  /** An error the test sets out to cause. */
  expected: [undefined, { option: true }],
  quiet: [
    async ({ page, expected }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await use();
      expect(errors.filter((e) => !expected?.test(e))).toEqual([]);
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
  await page.getByRole("link", { name: "Progress" }).click();
  await page.getByLabel("Or paste it here").fill(text);
  await page.getByRole("button", { name: "Bring it in" }).click();
}

export interface Saved {
  cards: { id: string; last: number; right: number; wrong: number; recallDays: number }[];
  flags?: string[];
  session?: { pos: number; steps: unknown[] };
}

/** Everything the app has stored on this device. */
export const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Saved>((done) => {
        const open = indexedDB.open("anatomy-revision");
        open.onsuccess = () => {
          const tx = open.result.transaction(["cards", "kv"]);
          const cards = tx.objectStore("cards").getAll();
          const flags = tx.objectStore("kv").get("flags");
          const session = tx.objectStore("kv").get("session");
          tx.oncomplete = () => {
            open.result.close();
            done({ cards: cards.result, flags: flags.result, session: session.result });
          };
        };
      }),
  );

/** What the first release really stored after six evenings of use, the last one stopped halfway. See e2e/fixtures. */
export const stage1 = JSON.parse(readFileSync("e2e/fixtures/stage-1-saved.json", "utf8")) as Saved & { version: number };
/** An hour after that last session began. */
export const STAGE_1_LATER = new Date("2026-12-23T20:00:00Z").getTime();

/** Puts the first release's data in place, the way that release created it, before the app is opened. */
export async function seedStage1(page: Page) {
  await page.goto("./favicon.svg");
  await page.evaluate(
    (saved) =>
      new Promise<void>((done, fail) => {
        const open = indexedDB.open("anatomy-revision", 1);
        open.onupgradeneeded = () => {
          open.result.createObjectStore("cards", { keyPath: "id" });
          open.result.createObjectStore("kv");
        };
        open.onerror = () => fail(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(["cards", "kv"], "readwrite");
          for (const c of saved.cards) tx.objectStore("cards").put(c);
          tx.objectStore("kv").put(saved.flags, "flags");
          tx.objectStore("kv").put(saved.session, "session");
          tx.oncomplete = () => {
            open.result.close();
            done();
          };
        };
      }),
    stage1,
  );
}

/** A progress file in which every card listed is learnt, unless `change` says otherwise. */
export const progressFile = (list: { id: string }[], at: number, change: Record<string, unknown> = {}) =>
  JSON.stringify({
    app: "anatomy-revision",
    version: 1,
    records: list.map(({ id }) => ({ id, due: at + 60 * DAY, last: at - DAY, stability: 90, difficulty: 5, interval: 60, reps: 4, lapses: 0, recallDays: 3, lastRecall: "2026-12-20", right: 6, wrong: 0, started: "2026-12-01", ...change })),
    flags: [],
  });

type Press = (name: "show" | "knew" | "missed" | "next" | "option" | "numbers" | "spot") => Promise<void>;

/** Answers by touch or by keyboard, using only that. */
export function presser(page: Page, how: "touch" | "keyboard", hasTouch: boolean): Press {
  if (how === "keyboard") {
    const keys = { show: "Space", knew: "2", missed: "1", next: "Enter", option: "2", numbers: "n", spot: "2" };
    return (name) => page.keyboard.press(keys[name]);
  }
  const find = {
    show: page.getByRole("button", { name: "Show answer" }),
    knew: page.getByRole("button", { name: "Knew it" }),
    missed: page.getByRole("button", { name: "Didn't know" }),
    next: page.getByRole("button", { name: /^(Next|Finish)/ }),
    option: page.locator(".opts button").nth(1),
    numbers: page.getByRole("button", { name: "Choose by number" }),
    spot: page.getByRole("button", { name: "Spot 2", exact: true }),
  };
  return (name) => (hasTouch ? find[name].tap() : find[name].click());
}

/** Works through the session until it ends, or until `stopAt`. */
export async function answer(page: Page, press: Press, stopAt = Infinity) {
  for (;;) {
    const [n, total] = await position(page);
    if (n >= stopAt) return;
    if (await page.locator(".label-it").count()) {
      if (await page.locator(".by-tap").count()) {
        await press("numbers");
        await press("spot");
      } else await press("option");
      await expect(page.locator(".verdict h2")).toBeVisible();
      await press("next");
    } else if (await page.locator(".quiz").count()) {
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

/** How much colour is in a painted picture, from 0 for a grey one. */
export const colourIn = (page: Page, selector: string) =>
  page.locator(selector).evaluate((c) => {
    const { width, height } = c as HTMLCanvasElement;
    const d = (c as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, width, height).data;
    let [sum, n] = [0, 0];
    for (let i = 0; i < d.length; i += 16)
      if (d[i + 3]! > 30) {
        sum += Math.max(d[i]!, d[i + 1]!, d[i + 2]!) - Math.min(d[i]!, d[i + 1]!, d[i + 2]!);
        n++;
      }
    return n ? sum / n : 0;
  });
