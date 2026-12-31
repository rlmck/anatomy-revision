import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { answer, cards, colourIn, core, DAY, EVENING, importOld, open, pickTopic, position, presser, progressFile, type Saved, seedStage1, STAGE_1_LATER, stage1, stored, subject, test, nameOnBack } from "./helpers";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click();
const byId = (s: Saved) => [...s.cards].sort((a, b) => a.id.localeCompare(b.id));

test("progress saved by the first release survives, and its half-done session carries on", async ({ page }) => {
  await seedStage1(page);
  await open(page, STAGE_1_LATER);
  expect(byId(await stored(page))).toEqual(byId(stage1));
  await expect(h1(page)).toHaveText("Your daily lesson");
  await expect(page.getByText(`You're on ${stage1.session!.pos + 1} of ${stage1.session!.steps.length}`)).toBeVisible();

  await go(page, "Progress");
  await expect(page.locator(".whole h2")).toHaveText(`${stage1.cards.filter((c) => c.recallDays >= 2).length} of ${core.length} core cards learnt`);
  await expect(page.locator(".flagged li")).toHaveCount(stage1.flags!.length);

  await go(page, "Today");
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false));
  await expect(h1(page)).toHaveText("That's today done");
  const after = await stored(page);
  expect(after.flags).toEqual(stage1.flags);
  // Nothing lost: every card is still there with at least as many answers.
  for (const c of stage1.cards) {
    const now = after.cards.find((x) => x.id === c.id)!;
    expect(now.right + now.wrong, c.id).toBeGreaterThanOrEqual(c.right + c.wrong);
  }
  await page.reload();
  await expect(h1(page)).toHaveText("That's today done");
});

test("progress moves between two browsers, and the latest answer to each card wins", async ({ page, browser }, info) => {
  const other = await (await browser.newContext({ ...info.project.use, baseURL: info.project.use.baseURL })).newPage();
  // Both start the same new cards. The laptop is an hour later, gets the first four wrong and goes further.
  await open(page);
  await page.keyboard.press("Enter");
  await answer(page, presser(page, "keyboard", false), 5);
  await open(other, EVENING + 3_600_000);
  await other.keyboard.press("Enter");
  for (let n = 1; n <= 7; n++) {
    await other.keyboard.press("Space");
    if (n === 1) await other.keyboard.press("f");
    await other.keyboard.press(n <= 4 ? "1" : "2");
    await expect(other.locator(".count")).toHaveText(new RegExp(`^${n + 1} of`));
  }
  const [phone, laptop] = [await stored(page), await stored(other)];
  const shared = phone.cards.filter((c) => laptop.cards.some((x) => x.id === c.id));
  expect(shared).toHaveLength(4);
  // And the phone then answers one of the shared cards again, later than the laptop did.
  await page.keyboard.press("Escape");
  await other.keyboard.press("Escape");
  await page.clock.setSystemTime(EVENING + 2 * DAY);
  await importOld(page, progressFile([shared[0]!], EVENING + 2 * DAY, { last: EVENING + 2 * DAY - 1000, right: 9 }));

  const save = async (from: Page) => {
    await go(from, "Progress");
    const [file] = await Promise.all([from.waitForEvent("download"), from.getByRole("button", { name: "Save to a file" }).click()]);
    return readFileSync(await file.path(), "utf8");
  };
  const bring = async (to: Page, text: string, says: string) => {
    await go(to, "Progress");
    await to.locator("input[type=file]").setInputFiles({ name: "progress.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(to.getByText(says)).toBeVisible();
  };
  const [fromPhone, fromLaptop] = [await save(page), await save(other)];
  await other.clock.setSystemTime(EVENING + 2 * DAY);
  await bring(other, fromPhone, "Brought in 1 card. 3 cards already had the same or a more recent answer here, so they were left alone.");
  await bring(page, fromLaptop, "Brought in 6 cards. 1 card already had");
  const [a, b] = [await stored(page), await stored(other)];
  expect(byId(a)).toEqual(byId(b));
  expect(a.cards).toHaveLength(7);
  expect(a.cards.find((c) => c.id === shared[0]!.id)).toMatchObject({ right: 9 });
  for (const c of shared.slice(1)) expect(a.cards.find((x) => x.id === c.id)).toEqual(laptop.cards.find((x) => x.id === c.id));
  expect(a.flags).toEqual(b.flags);
  // Doing it again changes nothing.
  await bring(page, fromLaptop, "Everything in that file is already here.");
  expect(await stored(page)).toEqual(a);
  await other.context().close();
});

test("a file from a newer version is refused with a reason", async ({ page }) => {
  await open(page);
  await importOld(page, '{"app":"anatomy-revision","version":99,"records":[]}');
  await expect(page.getByText("That file is from a newer version.")).toBeVisible();
});

for (const how of ["touch", "keyboard"] as const)
  test(`choosing flashcards or a quiz for today, by ${how}`, async ({ page, hasTouch }) => {
    await open(page);
    // The choice is in About, out of the way of the one thing on the front page.
    const choose = async (name: string, key: string, times = 1) => {
      await page.getByRole("link", { name: "About" }).click();
      const group = page.getByRole("group", { name: "What the daily lesson is made of" });
      const radio = group.getByRole("radio", { name });
      if (how === "touch") return hasTouch ? radio.tap({ force: true }) : radio.click({ force: true });
      await group.getByRole("radio", { checked: true }).focus();
      for (let i = 0; i < times; i++) await page.keyboard.press(key);
    };
    await choose("Quiz", "ArrowRight", 2);
    await page.reload();
    await expect(page.getByRole("radio", { name: "Quiz" })).toBeChecked();
    await go(page, "Today");
    await expect(page.locator(".start")).toContainText("all multiple choice");
    if (how === "touch") await page.getByRole("button", { name: "Start your daily lesson" }).click();
    else await page.keyboard.press("Enter");
    await expect(page.locator(".quiz")).toBeVisible();
    const press = presser(page, how, !!hasTouch);
    await answer(page, press, 4);
    const met = (await stored(page)).cards;
    expect(met).toHaveLength(3);
    expect(met.every((c) => c.recallDays === 0)).toBe(true);

    // Changing your mind halfway keeps the place.
    await (how === "touch" ? page.getByRole("button", { name: "Stop for now" }).click() : page.keyboard.press("Escape"));
    await choose("Flashcards", "ArrowLeft");
    await go(page, "Today");
    await expect(page.getByText("You're on 4 of")).toBeVisible();
    await (how === "touch" ? page.getByRole("button", { name: "Carry on" }).click() : page.keyboard.press("Enter"));
    await expect(page.getByRole("button", { name: "Show answer" })).toBeVisible();
    await answer(page, press);
    await expect(h1(page)).toHaveText("That's today done");
  });

for (const how of ["touch", "keyboard"] as const)
  test(`a round on chosen topics, by ${how}`, async ({ page, hasTouch }) => {
    await open(page);
    await go(page, "Practice");
    await expect(h1(page)).toHaveText("Practice");
    const topic = page.getByRole("checkbox", { name: /^Heart structure/ });
    if (how === "touch") {
      const tap = async (l: ReturnType<Page["locator"]>) => (hasTouch ? l.tap({ force: true }) : l.click({ force: true }));
      await tap(page.locator(".quarters a", { hasText: "Cardiorespiratory" }));
      await pickTopic(page, /^Heart structure/);
      await tap(page.getByRole("button", { name: "Flashcards" }));
    } else {
      await page.keyboard.press("3");
      await expect(h1(page)).toHaveText("Cardiorespiratory");
      await page.getByRole("button", { name: "Choose cards" }).focus();
      await page.keyboard.press("Enter");
      await topic.focus();
      await page.keyboard.press("Space");
      await expect(topic).toBeChecked();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.keyboard.press("c");
    }
    const heart = cards.filter((c) => c.topic === "heart");
    const press = presser(page, how, !!hasTouch);
    const total = Math.min(12, heart.length);
    expect(await position(page)).toEqual([1, total]);

    // Stopping keeps the place, and the day's own session is untouched.
    await answer(page, press, 3);
    await (how === "touch" ? page.getByRole("button", { name: "Stop for now" }).click() : page.keyboard.press("Escape"));
    await expect(page.locator(".resume")).toContainText(`Heart structure, 3 of ${total}`);
    expect((await stored(page)).session).toBeUndefined();
    await page.reload();
    await page.getByRole("button", { name: "Carry on" }).click();
    expect((await position(page))[0]).toBe(3);
    await answer(page, press);
    await expect(h1(page)).toHaveText(/^\d+ of \d+ known$/);
    const done = (await stored(page)).cards;
    expect(done).toHaveLength(total);
    for (const c of done) expect(heart.map((x) => x.id)).toContain(c.id);
  });

test("another round of a quiz keeps the same choices", async ({ page }) => {
  await open(page);
  await subject(page, "Neuro");
  await page.keyboard.press("q");
  const press = presser(page, "keyboard", false);
  await answer(page, press);
  await expect(h1(page)).toHaveText(/^\d+ of 12 right$/);
  await page.reload();
  await expect(h1(page)).toHaveText(/^\d+ of 12 right$/);
  await page.keyboard.press("m");
  await answer(page, press);
  const seen = (await stored(page)).cards.map((c) => cards.find((x) => x.id === c.id)!);
  expect(seen).toHaveLength(24);
  expect(seen.every((c) => c.deck === "neuro")).toBe(true);
});

test("a part of the body opens its guide, and practice starts from there", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Knee/ }).click();
  await expect(h1(page)).toHaveText("Knee");
  await page.getByRole("button", { name: "Flashcards" }).click();
  await expect(page.locator(".where")).toContainText("New card");
  await page.keyboard.press("Escape");
  await expect(page.locator(".resume")).toContainText(`Knee, 1 of ${Math.min(12, cards.filter((c) => c.topic === "knee").length)}`);
  await go(page, "Progress");
  await page.getByRole("button", { name: /^Brain/ }).click();
  await expect(h1(page)).toHaveText("Brain");
});

test("the map fills in as cards are met and learnt", async ({ page }) => {
  await open(page);
  await go(page, "Progress");
  const body = '.figure[data-view="front"] canvas';
  await expect(page.locator(body)).toBeVisible();
  await page.waitForTimeout(400);
  const pale = await colourIn(page, body);
  const front = core.filter((c) => c.topic === "hip" || c.topic === "shoulder" || c.topic === "trunk");
  await importOld(page, progressFile(front, EVENING, { recallDays: 1 }));
  await expect.poll(() => colourIn(page, body)).toBeGreaterThan(pale + 5);
  await page.waitForTimeout(300);
  const met = await colourIn(page, body);
  await importOld(page, progressFile(front, EVENING, { last: EVENING - 1000 }));
  await expect.poll(() => colourIn(page, body)).toBeGreaterThan(met + 5);
  // The map counts the extra cards as well as the core ones.
  const shoulder = [core, cards].map((all) => all.filter((c) => c.topic === "shoulder").length);
  await expect(page.locator('.lab[data-region="Shoulder"]')).toContainText(`Shoulder${shoulder[0]} of ${shoulder[1]} met${shoulder[0]} learnt`);
  await expect(page.locator(".whole h2")).toHaveText(`${front.length} of ${core.length} core cards learnt`);
});

test("weak spots and flagged cards can be gone over, and say so when there are none", async ({ page }) => {
  await open(page);
  await subject(page, "A bit of everything");
  for (const [name, says] of [
    ["Weak spots", "No weak spots here yet"],
    ["Flagged", "No flagged cards yet"],
  ] as const) {
    await page.getByRole("button", { name: /(Choose|Change) cards$/ }).click();
    await page.getByRole("radio", { name }).check({ force: true });
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.locator("main").getByRole("status")).toContainText(says);
    await expect(page.getByRole("button", { name: "Flashcards" })).toBeDisabled();
  }
  await seedStage1(page);
  await open(page, STAGE_1_LATER + DAY);
  await go(page, "Progress");
  const worst = await page.locator(".detail .missed").first().locator("b").allTextContents();
  expect(worst.length).toBeGreaterThan(3);
  await page.keyboard.press("w");
  const terms: string[] = [];
  const [, total] = await position(page);
  for (let i = 1; i <= total; i++) {
    await page.keyboard.press("Space");
    terms.push(await nameOnBack(page));
    await page.keyboard.press("2");
  }
  for (const t of worst) expect(terms).toContain(t);
  await expect(page.locator(".summary .lede")).toHaveText("Weak spots");
});

test("the topic isn't shown when the word is what's being asked for", async ({ page }) => {
  await open(page);
  await subject(page, "Musculoskeletal");
  await pickTopic(page, /^Knee/);
  await page.keyboard.press("c");
  let asked = 0;
  while (await page.locator(".ask").count()) {
    const def = (await page.locator(".ask h1.def").count()) > 0;
    if (def) {
      asked++;
      expect(await page.locator(".ask").innerText()).toMatch(/^New card\n/);
    } else await expect(page.locator(".where")).toHaveText("New card, knee");
    await page.keyboard.press("Space");
    // It's back once the word is up. When the word was the question, the word itself takes its place.
    if (def) await expect(page.locator(".where")).toContainText("knee");
    else await expect(page.locator(".answer .name")).toBeVisible();
    await page.keyboard.press("2");
  }
  expect(asked).toBeGreaterThan(0);
});

for (const scheme of ["light", "dark"] as const)
  test.describe(() => {
    test.use({ colorScheme: scheme, contextOptions: { reducedMotion: "reduce" } });
    test(`the status bar matches the page everywhere, on a ${scheme} device`, async ({ page }) => {
      const seen = new Set<string>();
      const matches = async () => {
        await expect
          .poll(() =>
            page.evaluate(() => {
              const box = document.createElement("i");
              box.style.color = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content;
              document.body.append(box);
              const bar = getComputedStyle(box).color;
              box.remove();
              return bar === getComputedStyle(document.documentElement).backgroundColor;
            }),
          )
          .toBe(true);
        seen.add(await page.locator('meta[name="theme-color"]').getAttribute("content").then(String));
      };
      const brightness = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g)!.slice(0, 3).reduce((n, x) => n + Number(x), 0) / 3);
      await open(page);
      await matches();
      expect(await brightness())[scheme === "dark" ? "toBeLessThan" : "toBeGreaterThan"](scheme === "dark" ? 60 : 200);
      for (const deck of ["Foundations", "Musculoskeletal", "Neuro", "Cardiorespiratory"] as const) {
        await subject(page, deck);
        await matches();
        await page.keyboard.press("c");
        await matches();
        await page.keyboard.press("Escape");
        await matches();
      }
      expect(seen.size).toBe(5);
      // Choosing the other theme by hand changes it too, and it's right from the first paint after that.
      await go(page, "About");
      await page.getByRole("radio", { name: scheme === "dark" ? "Light" : "Dark", exact: true }).check();
      await matches();
      expect(await brightness())[scheme === "dark" ? "toBeGreaterThan" : "toBeLessThan"](scheme === "dark" ? 200 : 60);
      await page.reload();
      await matches();
      await page.getByRole("radio", { name: "Match my device" }).check();
      await page.emulateMedia({ colorScheme: scheme === "dark" ? "light" : "dark" });
      await matches();
    });
  });

test("Progress says how much of the whole app is done, and what's been done is still counted after a reload", async ({ page }) => {
  await open(page);
  await go(page, "Progress");
  await expect(h1(page)).toHaveText("0% of the whole app done");
  await importOld(page, progressFile(cards, EVENING));
  const all = Number(/(\d+)%/.exec((await h1(page).textContent())!)![1]);
  expect(all).toBeGreaterThan(40);
  expect(all).toBeLessThan(100);
  const row = (name: string) => page.locator(".whole-app li").filter({ hasText: name });
  await expect(row("Cards")).toContainText(`${cards.length} of ${cards.length} met, ${cards.length} learnt`);

  // A condition counts once every part of it has been opened, and not before.
  await row("Conditions").getByRole("button").click();
  await page.locator(".cover").first().click();
  for (const part of ["Tests", "Grade", "Treat"]) await page.getByRole("button", { name: part }).click();
  await go(page, "Progress");
  await expect(row("Conditions")).toContainText("0 of");
  await row("Conditions").getByRole("button").click();
  await page.locator(".cover").first().click();
  await page.getByRole("button", { name: "Rehab" }).click();
  await go(page, "Progress");
  await expect(row("Conditions")).toContainText("1 of");
  await page.reload();
  await expect(row("Conditions")).toContainText("1 of");
});
