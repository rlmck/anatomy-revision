import { expect } from "@playwright/test";
import { answer, cards, EVENING, importOld, open, presser, progressFile, test, inLesson } from "./helpers";

// Everything else runs with motion off. These run with it on, as most people will have it.
test.use({ contextOptions: { reducedMotion: "no-preference" } });

for (const how of ["touch", "keyboard"] as const)
  test(`a whole session with motion on, by ${how}`, async ({ page, hasTouch }) => {
    test.slow(); // several 3D pictures, drawn without a graphics chip
    await open(page);
    await importOld(page, progressFile(cards.filter((c) => c.topic === "shoulder").slice(0, 6), EVENING - 86_400_000));
    await page.getByRole("link", { name: "Today" }).click();
    if (how === "touch") await page.getByRole("button", { name: "Start your daily lesson" }).click();
    else await page.keyboard.press("Enter");
    expect((await inLesson(page)).label).toBeGreaterThan(0);
    await answer(page, presser(page, how, !!hasTouch));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");
  });

test("quick fingers never lose a tap or a key while something is moving", async ({ page, hasTouch }) => {
  await open(page);
  await page.getByRole("link", { name: "Practice" }).click();
  // Straight away, while the screen is still arriving.
  const deck = page.locator(".quarters a", { hasText: "Neuro" });
  await deck.waitFor();
  const box = (await deck.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Neuro");
  await page.keyboard.press("c");
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Space");
    await page.keyboard.press("2");
  }
  await expect(page.locator(".count")).toHaveText("6 of 12");
});

test("screens grow out of what was tapped, and nothing moves with reduced motion", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Screens change at once in Safari");
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    (window as unknown as { grew: string[] }).grew = [];
    document.startViewTransition = ((f: () => void) => {
      const named = [...document.querySelectorAll<HTMLElement>("[data-growable]")].filter((e) => e.style.viewTransitionName === "grow").length;
      (window as unknown as { grew: string[] }).grew.push(String(named));
      return start(f);
    }) as typeof document.startViewTransition;
  });
  await open(page);
  const grew = () => page.evaluate(() => (window as unknown as { grew: string[] }).grew);
  await page.getByRole("link", { name: "Guides" }).click();
  await page.locator(".cover").first().click();
  await expect(page.locator(".page.guide h1")).toBeVisible();
  expect((await grew()).at(-1)).toBe("1");
  const n = (await grew()).length;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your daily lesson");
  expect((await grew()).length).toBe(n);
});

test("an answer flying into its group in Sort it never catches a tap", async ({ page }) => {
  await open(page);
  await page.goto("./#/games");
  await page.getByRole("button", { name: "Play Sort it" }).click();
  await expect(page.locator(".tray .item")).toBeVisible();
  // Nothing can be touched until the screen has finished arriving.
  await page.waitForFunction(() => {
    const r = document.querySelector(".tray .item")!.getBoundingClientRect();
    return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".item");
  });
  const caught = await page.evaluate(async () => {
    let flights = 0;
    let caught = 0;
    for (let n = 0; n < 5; n++) {
      document.querySelectorAll<HTMLElement>(".bin button")[n % 2]!.click();
      await new Promise((r) => setTimeout(r, 40));
      for (const chip of document.querySelectorAll<HTMLElement>(".sorted")) {
        for (const a of chip.getAnimations().filter((a) => a.id === "glide")) {
          flights++;
          a.pause();
          for (let at = 0; at < 340; at += 20) {
            a.currentTime = at;
            const r = chip.getBoundingClientRect();
            const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            if (top && chip.contains(top)) caught++;
          }
          a.finish();
        }
      }
    }
    return { flights: flights > 0, caught };
  });
  expect(caught).toEqual({ flights: true, caught: 0 });
});

test("a card shuts with a movement, and its tabs stay behind it", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Screens change at once in Safari");
  await page.addInitScript(() => {
    const w = window as unknown as { moves: string[][]; refused: string[] };
    [w.moves, w.refused] = [[], []];
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((f: () => void) => {
      const t = start(f);
      t.ready.then(
        () => w.moves.push(document.getAnimations().map((a) => (a.effect as KeyframeEffect).pseudoElement ?? "")),
        (e: Error) => w.refused.push(e.message),
      );
      return t;
    }) as typeof document.startViewTransition;
  });
  await open(page);
  await page.goto("./#/guide/shoulder");
  await page.locator("[data-card] .tile").first().click();
  await expect(page.locator(".card-sheet")).toBeVisible();
  await page.waitForFunction(() => !document.documentElement.dataset.move);
  await page.keyboard.press("Escape");
  await expect(page.locator(".card-sheet")).toHaveCount(0);
  await page.waitForFunction(() => !document.documentElement.dataset.move);
  const { moves, refused } = await page.evaluate(() => {
    const w = window as unknown as { moves: string[][]; refused: string[] };
    return { moves: w.moves, refused: w.refused };
  });
  expect(refused).toEqual([]);
  expect(moves.at(-1)).toContain("::view-transition-old(sheet)");
  expect(moves.at(-1)!.join()).not.toContain("tabs");
});
