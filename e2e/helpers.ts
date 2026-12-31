import { readFileSync } from "node:fs";
import { expect, type Locator, type Page, test as base } from "@playwright/test";

/** How long the 3D body may take to appear. Without a graphics chip, on GitHub, it takes much longer. */
export const BODY_WAIT = process.env.CI ? 60_000 : 20_000;

export const cards = JSON.parse(readFileSync("content/cards.json", "utf8")) as { id: string; deck: string; topic: string; term: string; definition: string; tier: string; rank?: number }[];
export const cases = JSON.parse(readFileSync("content/cases.json", "utf8")) as { id: string; title: string; steps: { q: string; short: string; say: string; card: string }[] }[];
export const core = cards.filter((c) => c.tier === "core");
export const DAY = 86_400_000;
/** 7 pm on a study evening. */
export const EVENING = new Date("2026-12-23T19:00:00Z").getTime();

/** Every test fails if the page logs an error, whatever else it was checking. */
export const test = base.extend<{ quiet: void; expected: RegExp | undefined }>({
  /** An error the test sets out to cause. */
  expected: [undefined, { option: true }],
  quiet: [
    async ({ page, expected }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      // Safari says it skips a viewport setting that only Android has. That isn't a fault.
      page.on("console", (m) => m.type() === "error" && !m.text().includes('"interactive-widget" not recognized') && errors.push(m.text()));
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

/** Installed and running from the stored copy, as on every visit after the first. */
export async function installed(page: Page) {
  await page.goto("./#/about");
  await expect(page.getByText("Ready to use with no signal.")).toBeVisible({ timeout: BODY_WAIT });
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** Publishes a new version, as far as this browser can tell, and waits until it's stored. */
export async function publish(page: Page, baseURL: string, release = "2") {
  await page.context().addCookies([{ name: "release", value: release, url: baseURL }]);
  await page.evaluate(async () => {
    const reg = (await navigator.serviceWorker.getRegistration())!;
    await reg.update();
    while (!reg.waiting) await new Promise((r) => setTimeout(r, 50));
  });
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
  session?: { pos: number; steps: { kind: string }[] };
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

/** How many of each kind are in the lesson that has just been started. The front page doesn't say. */
export async function inLesson(page: Page) {
  await expect(page.locator(".count")).toHaveText(/^1 of/);
  await expect.poll(async () => (await stored(page)).session?.steps.length ?? 0).toBeGreaterThan(0);
  const n: Record<string, number> = {};
  for (const { kind } of (await stored(page)).session!.steps) n[kind] = (n[kind] ?? 0) + 1;
  return n;
}

/** Changes what the daily lesson is made of, in About. */
export async function lessonOf(page: Page, name: "Mixed" | "Flashcards" | "Quiz") {
  await page.getByRole("link", { name: "About" }).click();
  await page.getByRole("radio", { name, exact: true }).check({ force: true });
  await page.goto("./#/");
  await expect(page.locator(".start")).toBeVisible();
}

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

/**
 * Taps, or clicks if there's no touch, at the pace of a person. The app takes a second tap within 0.4 seconds in the same
 * place for a double tap. Where a tap will land isn't known for certain until it does, so this waits wherever it is.
 */
const lastTap = new WeakMap<Page, number>();
export async function tap(l: Locator, hasTouch = true) {
  const page = l.page();
  await l.waitFor();
  const left = (lastTap.get(page) ?? 0) + 500 - Date.now();
  if (left > 0) await page.waitForTimeout(left);
  await (hasTouch ? l.tap() : l.click());
  lastTap.set(page, Date.now());
}

/** From any page, to one subject's page in Practice. */
export async function subject(page: Page, name: "Musculoskeletal" | "Neuro" | "Cardiorespiratory" | "Foundations" | "A bit of everything") {
  await page.goto("./#/practice");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Practice");
  await page.locator(".quarters a", { hasText: name }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
}

/** Ticks one topic, on a subject's page in Practice or above the list of games. */
export async function pickTopic(page: Page, name: RegExp) {
  await page.getByRole("button", { name: /(Choose|Change) (topics|cards)$/ }).click();
  await page.getByRole("checkbox", { name }).check({ force: true });
  await page.getByRole("button", { name: /^Use / }).click();
}

type Press = ((name: "show" | "knew" | "missed" | "next" | "option" | "numbers" | "spot") => Promise<void>) & { how: "touch" | "keyboard"; hasTouch: boolean };

/** Answers by touch or by keyboard, using only that. */
export function presser(page: Page, how: "touch" | "keyboard", hasTouch: boolean): Press {
  if (how === "keyboard") {
    const keys = { show: "Space", knew: "2", missed: "1", next: "Enter", option: "2", numbers: "n", spot: "2" };
    return Object.assign((name: keyof typeof keys) => page.keyboard.press(keys[name]), { how, hasTouch });
  }
  const find = {
    show: page.getByRole("button", { name: "Show answer" }),
    knew: page.getByRole("button", { name: "Knew it" }),
    missed: page.getByRole("button", { name: "Didn't know" }),
    next: page.getByRole("button", { name: /^(Next|Finish|See how it fits)/ }),
    option: page.locator(".opts button").nth(1),
    numbers: page.getByRole("button", { name: "Choose by number" }),
    spot: page.getByRole("button", { name: "Spot 2", exact: true }),
  };
  return Object.assign((name: keyof typeof find) => tap(find[name], hasTouch), { how, hasTouch });
}

/** Starts a game by its number, once the list is there to hear the key. */
export async function startGame(page: Page, key: string) {
  await page.goto("./#/games");
  await expect(page.getByRole("heading", { level: 1, name: "Games" })).toBeVisible();
  await page.keyboard.press(key);
}

/** Plays whichever game is showing to its end, using numbers or by tapping. Order and sorting are guessed at. */
export async function play(page: Page, how: "touch" | "keyboard", hasTouch: boolean) {
  // Which game it is can only be told once it's on the page.
  await expect(page.locator(".game")).toBeVisible();
  const over = page.locator(".game.answered .verdict h2");
  const hit = (l: Locator) => tap(l, hasTouch);
  if (await page.locator(".game.match").count()) {
    for (let left = await page.locator(".cell.a").count(); left > 0; left--) {
      const a = page.locator(".cell.a:not(.paired)").first();
      const i = (await a.getAttribute("data-cell"))!.slice(1);
      if (how === "keyboard") {
        const row = (side: string) => page.locator(`.cell.${side}`).evaluateAll((l, name) => l.findIndex((e) => (e as HTMLElement).dataset.cell === name) + 1, side + i);
        await page.keyboard.press(String(await row("a")));
        await page.keyboard.press(String(await row("b")));
      } else {
        await hit(a);
        await hit(page.locator(`[data-cell=b${i}]`));
      }
      await expect(page.locator(".cell.a:not(.paired)")).toHaveCount(left - 1);
    }
  } else if (await page.locator(".game.blitz").count()) {
    const off = page.getByRole("button", { name: "No clock" });
    if (await off.count()) await hit(off);
    for (let n = 1; n <= 12; n++) {
      await expect(page.locator(".blitz .hint")).toContainText(`${n} `);
      await (how === "keyboard" ? page.keyboard.press(n % 2 ? "1" : "ArrowRight") : hit(page.getByRole("button", { name: n % 2 ? "False" : "True" })));
    }
  } else if (await page.locator(".game.sort").count()) {
    const all = Number((await page.locator(".score").textContent())!.split(" of ")[1]);
    // All in one group, so that some are always wrong. Taking turns was once right every time, by luck.
    for (let n = 1; n <= all; n++) {
      await expect(page.locator(".score")).toHaveText(`${n} of ${all}`);
      await (how === "keyboard" ? page.keyboard.press("1") : hit(page.locator(".bin").first()));
    }
  } else {
    const all = Number((await page.locator(".score").textContent())!.split(" of ")[1]);
    for (let n = 0; n < all; n++)
      for (let k = 0; (await page.locator(".step.placed").count()) === n; k++) {
        if (how === "keyboard") await page.keyboard.press(String(k + 1));
        else await hit(page.locator(".waiting .step").nth(k));
      }
  }
  await expect(over).toBeVisible();
}

/** One decision in a case, answered the same way every time. */
export async function decide(page: Page, press: Press) {
  if (await page.locator(".case.by-tap").count()) {
    await press("numbers");
    await press("spot");
  } else await press("option");
  await expect(page.locator(".case .verdict h2")).toBeVisible();
}

/** Works through the session until it ends, or until `stopAt`. */
export async function answer(page: Page, press: Press, stopAt = Infinity) {
  for (;;) {
    const [n, total] = await position(page);
    if (n >= stopAt) return;
    if (await page.locator(".game").count()) {
      await play(page, press.how, press.hasTouch);
      await press("next");
    } else if (await page.locator(".case").count()) {
      for (let at = 1; !(await page.locator(".summing-up").count()); at++) {
        await decide(page, press);
        await press("next");
        await expect(page.locator(".case.answered:not(.summing-up)"), `step ${at}`).toHaveCount(0);
      }
      await press("next");
    } else if (await page.locator(".label-it").count()) {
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

/** The name on the back of a flashcard: the heading, or the small line above it when the name was the question. */
export const nameOnBack = async (page: Page) => (await page.locator(".answer").locator(".name b, h1:not(.def)").first().textContent())!;
