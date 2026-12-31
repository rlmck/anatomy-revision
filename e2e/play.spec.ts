import { readFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import { answer, cards, cases, DAY, decide, EVENING, importOld, open, play, position, presser, progressFile, startGame, stored, tap, test, inLesson } from "./helpers";

const vivas = JSON.parse(readFileSync("content/viva.json", "utf8")) as { q: string; points: string[]; why: { q: string; a: string }; card: string }[];
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const GAMES = ["Match", "Blitz", "Sort it", "In order"] as const;

async function start(page: Page, what: "games" | "cases" | "viva") {
  await open(page);
  await page.goto(`./#/${what}`);
  await expect(h1(page)).toHaveText({ games: "Games", cases: "Patient cases", viva: "Quiz me" }[what]);
}

/** Drags with a mouse, or with a finger where there's a touch screen and a way to say so, which WebKit lacks. */
async function pull(page: Page, from: Locator, to: Locator | [dx: number, dy: number], hasTouch: boolean) {
  await from.scrollIntoViewIfNeeded();
  const mid = (b: { x: number; y: number; width: number; height: number }) => [b.x + b.width / 2, b.y + b.height / 2] as const;
  const [x1, y1] = mid((await from.boundingBox())!);
  const [x2, y2] = Array.isArray(to) ? [x1 + to[0], y1 + to[1]] : mid((await to.boundingBox())!);
  const at = (i: number) => [x1 + ((x2 - x1) * i) / 6, y1 + ((y2 - y1) * i) / 6] as const;
  if (!hasTouch || page.context().browser()!.browserType().name() !== "chromium") {
    await page.mouse.move(x1, y1);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(...at(i));
    return page.mouse.up();
  }
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number }[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  await send("touchStart", [{ x: x1, y: y1 }]);
  for (let i = 1; i <= 6; i++) await send("touchMove", [{ x: at(i)[0], y: at(i)[1] }]);
  await send("touchEnd", []);
  await cdp.detach();
}

for (const how of ["touch", "keyboard"] as const)
  for (const [i, name] of GAMES.entries())
    test(`${name}, played by ${how}`, async ({ page, hasTouch }) => {
      await start(page, "games");
      const press = presser(page, how, !!hasTouch);
      if (how === "keyboard") await page.keyboard.press(String(i + 1));
      else await page.getByRole("button", { name: `Play ${name}` }).click();
      await play(page, how, !!hasTouch);
      // Nothing has been met yet, so nothing is counted against it.
      expect((await stored(page)).cards).toHaveLength(0);
      await page.reload();
      await expect(page.locator(".game.answered .verdict h2")).toBeVisible();
      if (how === "keyboard") await page.keyboard.press("m");
      else await tap(page.getByRole("button", { name: "Another round" }), hasTouch);
      await expect(page.locator(".game:not(.answered)")).toBeVisible();
      await play(page, how, !!hasTouch);
      if (how === "keyboard") await press("next");
      else await page.getByRole("button", { name: "Back to games" }).click();
      await expect(h1(page)).toHaveText("Games");
      if (name !== "Blitz") await expect(page.locator(".game-list li em")).toHaveCount(2);
    });

test("every game can be played by dragging", async ({ page, hasTouch }) => {
  await start(page, "games");
  const touch = !!hasTouch;
  const choose = async (game: string, set: string) => {
    await page.goto("./#/games");
    await page.locator("section", { has: page.getByRole("heading", { name: game }) }).getByRole("button", { name: set }).click();
  };
  await choose("Match", "Words for direction");
  const a = page.locator(".cell.a").first();
  const i = (await a.getAttribute("data-cell"))!.slice(1);
  await pull(page, a, page.locator(`[data-cell=b${i}]`), touch);
  await expect(page.locator(".cell.a.paired")).toHaveCount(1);
  // Let go over nothing, and nothing happens.
  await pull(page, page.locator(".cell.a:not(.paired)").first(), page.locator("h1"), touch);
  await expect(page.locator(".cell.chosen, .cell.bad")).toHaveCount(0);

  await choose("Blitz", "Words for direction");
  await pull(page, page.locator(".claim"), [20, 0], touch);
  await expect(page.locator(".telling p")).toHaveCount(0);
  await pull(page, page.locator(".claim"), [150, 0], touch);
  await expect(page.locator(".telling p")).toBeVisible();

  await choose("Sort it", "Two parts of the skeleton");
  await pull(page, page.locator(".item"), page.locator("h1"), touch);
  await expect(page.locator(".score")).toHaveText(/^1 of/);
  await pull(page, page.locator(".item"), page.locator(".bin").nth(1), touch);
  await expect(page.locator(".score")).toHaveText(/^2 of/);
  await expect(page.locator(".sorted")).toHaveCount(1);

  await choose("In order", "Down the spine");
  await pull(page, page.locator(".waiting .step", { hasText: "Sacrum" }), page.locator(".gap"), touch);
  await expect(page.locator(".placed")).toHaveCount(0);
  await pull(page, page.locator(".waiting .step", { hasText: "Atlas" }), page.locator(".gap"), touch);
  await expect(page.locator(".placed")).toHaveCount(1);
});

test("Blitz stops after a minute, and a pause in another app doesn't use it up", async ({ page }) => {
  await start(page, "games");
  await page.keyboard.press("2");
  await page.clock.runFor(20_000); // the clock waits for the first answer
  await page.keyboard.press("1");
  const hide = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", { value: h, configurable: true });
      Object.defineProperty(document, "visibilityState", { value: h ? "hidden" : "visible", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await page.clock.runFor(10_000);
  await hide(true);
  await page.clock.fastForward(300_000);
  await hide(false);
  await page.keyboard.press("2");
  await expect(page.locator(".blitz:not(.answered)")).toBeVisible();
  await page.clock.runFor(55_000);
  await expect(page.locator(".blitz.answered .verdict h2")).toContainText("right");
});

test("Blitz ends by saying which claims were right and which were wrong", async ({ page }) => {
  await start(page, "games");
  await page.keyboard.press("2");
  await page.getByRole("button", { name: "No clock" }).click();
  const claims: { t: string; right: boolean }[] = [];
  for (let n = 1; n <= 12; n++) {
    await expect(page.locator(".blitz .hint")).toContainText(`${n} `);
    const t = (await page.locator(".claim:not(.ghost) p").textContent())!;
    await page.keyboard.press("2"); // True, every time
    if (n < 12) claims.push({ t, right: (await page.locator(".telling p").textContent()) === "Right" });
    else claims.push({ t, right: (await page.locator(".claims .yes li p:first-child").allTextContents()).at(-1) === t });
  }
  const check = async () => {
    for (const [side, right] of [["yes", true], ["no", false]] as const) {
      const mine = claims.filter((c) => c.right === right).map((c) => c.t);
      expect(await page.locator(`.claims .${side} li p:first-child`).allTextContents()).toEqual(mine);
      for (const so of await page.locator(`.claims .${side} .so b`).allTextContents()) expect(so).toBe(right ? "True." : "You said true, but it's false.");
    }
    await expect(page.locator(".verdict h2")).toContainText(`${claims.filter((c) => c.right).length} right`);
  };
  await check();
  await page.reload();
  await expect(page.locator(".claims")).toBeVisible();
  await check();
});

for (const how of ["touch", "keyboard"] as const)
  test(`a patient case by ${how}, stopped halfway`, async ({ page, hasTouch }) => {
    await start(page, "cases");
    const press = presser(page, how, !!hasTouch);
    if (how === "keyboard") await page.keyboard.press("Enter");
    else await page.getByRole("button", { name: /Next one for you/ }).click();
    const title = await page.locator(".case-title").textContent();
    const c = cases.find((x) => x.title === title)!;
    for (const [i, s] of c.steps.entries()) {
      expect(await position(page)).toEqual([i + 1, c.steps.length]);
      await expect(h1(page)).toHaveText(s.q);
      // The feedback isn't on the page, seen or unseen, until it's been answered.
      expect(await page.locator("body").textContent()).not.toContain(s.say);
      await decide(page, press);
      await expect(page.locator(".verdict")).toContainText(s.say);
      if (i === 1) {
        await page.reload();
        await expect(page.locator(".verdict")).toContainText(s.say);
        await page.keyboard.press("Escape");
        await expect(h1(page)).toHaveText("Patient cases");
        await page.goto("./#/practice");
        await page.getByRole("button", { name: "Carry on" }).click();
      }
      await press("next");
    }
    await expect(page.locator(".chain li")).toHaveCount(c.steps.length);
    for (const [i, s] of c.steps.entries()) await expect(page.locator(".chain li b").nth(i)).toContainText(s.short);
    await (how === "keyboard" ? press("next") : page.getByRole("button", { name: "Back to cases" }).click());
    await expect(page.getByRole("button", { name: new RegExp(title!) })).toContainText("Done");
  });

test("a case can be told to somebody using a keyboard and hearing it", async ({ page }) => {
  await start(page, "cases");
  await page.keyboard.press("Enter");
  await expect(h1(page)).toBeFocused();
  await page.keyboard.press("1");
  await expect(page.locator(".verdict[role=status] h2")).toBeVisible();
  await expect(page.locator(".opts")).toContainText("(right answer)");
  await page.keyboard.press("Enter");
  await expect(h1(page)).toBeFocused();
});

for (const how of ["touch", "keyboard"] as const)
  test(`Quiz me by ${how} keeps the answer covered`, async ({ page, hasTouch }) => {
    await start(page, "viva");
    await page.getByRole("radio", { name: "Someone's with me" }).check({ force: true });
    const hit = (l: Locator) => tap(l, hasTouch);
    if (how === "keyboard") await page.keyboard.press("Enter");
    else await hit(page.getByRole("button", { name: /^Start 6 questions/ }));
    const button = (name: string) => page.getByRole("button", { name, exact: false }).last();
    for (let n = 1; n <= 6; n++) {
      expect(await position(page)).toEqual([n, 6]);
      const q = (await h1(page).textContent())!;
      const it = vivas.find((x) => x.q === q)!;
      const says = () => page.locator("body").textContent();
      for (const secret of [...it.points, it.why.q, it.why.a]) expect(await says()).not.toContain(secret);
      const lift = () => (how === "keyboard" ? page.keyboard.press("Space") : hit(button("Lift the cover")));
      await lift();
      for (const secret of [...it.points, it.why.q, it.why.a]) await expect(page.locator(".sheet")).toContainText(secret);
      await expect(page.getByRole("button", { name: "Got it" })).toBeInViewport({ ratio: 1 });
      if (n === 1) {
        // Dropped again in one go.
        await (how === "keyboard" ? page.keyboard.press("Space") : hit(page.getByRole("button", { name: "Cover it" })));
        expect(await says()).not.toContain(it.points[0]);
        // Marking means nothing while it's covered.
        await page.keyboard.press("2");
        expect((await position(page))[0]).toBe(1);
        await lift();
      }
      await (how === "keyboard" ? page.keyboard.press(n % 3 ? "2" : "1") : hit(page.getByRole("button", { name: n % 3 ? "Got it" : "Not yet" })));
    }
    await expect(h1(page)).toHaveText(/4 of 6 answered well/);
    const saved = (await stored(page)).cards;
    expect(saved).toHaveLength(6);
    for (const c of saved) expect(vivas.map((v) => v.card)).toContain(c.id);
  });

for (const how of ["touch", "keyboard"] as const)
  test(`Quiz me on your own by ${how}`, async ({ page, hasTouch }) => {
    await start(page, "viva");
    const hit = async (name: string | RegExp, key: string) => {
      if (how === "keyboard") return page.keyboard.press(key);
      const b = page.getByRole("button", { name }).last();
      await tap(b, hasTouch);
    };
    const says = () => page.locator("body").textContent();
    await hit(/^Start 6 questions/, "Enter");
    for (let n = 1; n <= 6; n++) {
      expect(await position(page)).toEqual([n, 6]);
      const q = (await h1(page).textContent())!;
      const it = vivas.find((x) => x.q === q)!;
      for (const secret of [...it.points, it.why.q, it.why.a]) expect(await says()).not.toContain(secret);
      await hit(/^Lift the cover/, "Space");
      for (const p of it.points) await expect(page.locator(".points")).toContainText(p);
      // The follow-up is a question too, so its answer has to be asked for.
      await expect(page.locator(".why")).toContainText(it.why.q);
      expect(await says()).not.toContain(it.why.a);
      await hit(it.points[0]!, "a");
      await expect(page.locator(".said")).toHaveText(`You said 1 of ${it.points.length}`);
      await hit(/^Show the answer/, "Space");
      await expect(page.locator(".why")).toContainText(it.why.a);
      await expect(page.getByRole("button", { name: "Got it" })).toBeInViewport({ ratio: 1 });
      await hit(n % 3 ? "Got it" : "Not yet", n % 3 ? "2" : "1");
    }
    await expect(h1(page)).toHaveText(/4 of 6 answered well/);
    expect((await stored(page)).cards).toHaveLength(6);
    // Another round is for one person too.
    await page.keyboard.press("m");
    await expect(page.locator(".solo")).toBeVisible();
  });

test("opposite each other, the question turns to face the person answering", async ({ page }, info) => {
  test.skip(info.project.name.endsWith("laptop"), "A laptop can't lie flat between two people");
  await start(page, "viva");
  await page.getByRole("radio", { name: "Someone's with me" }).check({ force: true });
  await page.getByRole("radio", { name: "Opposite each other" }).check({ force: true });
  await page.getByRole("button", { name: /^Start/ }).click();
  const turned = () => page.locator(".theirs").evaluate((e) => getComputedStyle(e).rotate + getComputedStyle(e).transform);
  expect(await turned()).toMatch(/180deg|matrix\(-1/);
  await page.reload();
  expect(await turned()).toMatch(/180deg|matrix\(-1/);
});

test("the day's session ends with a game and a case, and tomorrow's are different", async ({ page }) => {
  await open(page);
  await importOld(page, progressFile(cards, EVENING, { due: EVENING + 40 * DAY }));
  const seen: string[] = [];
  for (const day of [0, 1, 2, 3]) {
    await page.clock.setSystemTime(EVENING + day * DAY);
    await page.goto("./#/today");
    await page.reload();
    await expect(page.locator(".start")).toBeVisible();
    await page.keyboard.press("Enter");
    expect((await inLesson(page)).game).toBe(1);
    const press = presser(page, "keyboard", false);
    const [, total] = await position(page);
    await answer(page, press, total - 1);
    seen.push((await page.locator(".game .where").textContent())!);
    await answer(page, press, total);
    seen.push((await page.locator(".case-title").textContent())!);
    await answer(page, press);
    await expect(h1(page)).toHaveText("That's today done");
  }
  expect(new Set(seen).size).toBe(8);
  expect(new Set(seen.filter((_, i) => i % 2 === 0).map((s) => s.split(":")[0])).size).toBe(4);
});

test("a slip in a game brings a met card back sooner, and never pushes a right one far", async ({ page }) => {
  await open(page);
  await importOld(page, progressFile(cards, EVENING, { due: EVENING + 60 * DAY }));
  const due = async () => new Map(((await stored(page)).cards as unknown as { id: string; due: number }[]).map((c) => [c.id, c.due]));
  const before = await due();
  await startGame(page, "3");
  await play(page, "keyboard", false);
  const after = await due();
  const moved = [...after].filter(([id, d]) => d !== before.get(id));
  expect(moved.length).toBeGreaterThan(0);
  expect(moved.some(([id, d]) => d < before.get(id)!)).toBe(true);
  for (const [id, d] of moved) expect(d).toBeLessThan(before.get(id)! + 60 * DAY);
});
