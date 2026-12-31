import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { answer, BODY_WAIT, cards, cases, DAY, decide, EVENING, importOld, installed, oldProgress, open, play, position, presser, progressFile, publish, seedStage1, STAGE_1_LATER, subject, test, tap, nameOnBack } from "./helpers";

/** Accessibility, layout and a picture of each screen, in both themes. Pictures land in test-results/screens. */
async function look(page: Page, name: string, project: string, theme: string) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  // Pictures fade in as they load. Wait for the ones on screen.
  await page.waitForFunction(() => [...document.images].every((i) => i.complete || i.getBoundingClientRect().top > innerHeight || i.getBoundingClientRect().bottom < 0));
  // Loaded isn't yet drawn: each one is unpacked first.
  await page.evaluate(() => Promise.all([...document.images].filter((i) => i.naturalWidth && i.getBoundingClientRect().top < innerHeight).map((i) => i.decode().catch(() => {}))));
  await page.waitForTimeout(80);
  await page.screenshot({ path: `test-results/screens/${name}-${project}-${theme}.png` });
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect.soft(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), name).toEqual([]);

  const problems = await page.evaluate(() => {
    const out: string[] = [];
    const app = document.getElementById("app")!;
    const wide = app.scrollWidth - app.clientWidth;
    if (wide > 0) out.push(`scrolls sideways by ${wide}px`);
    const phone = innerWidth < 900;
    for (const el of document.querySelectorAll<HTMLElement>("button, nav a, label:has(input), h1, h2, p, td, li, .count")) {
      const r = el.getBoundingClientRect();
      // The cover in Quiz me is a panel, not a button near the edge.
      if (r.width < 2 || el.closest(".sr, .tags, .tiles, [data-showing]") || el.matches(".sr, .labs *, .cover-up")) continue;
      // A small dot can still take a big tap, through its ::after.
      const tall = Math.max(r.height, el.matches(".number, .word-look, .see button") ? parseFloat(getComputedStyle(el, "::after").height) : 0);
      const what = `${el.tagName.toLowerCase()} "${el.textContent!.trim().slice(0, 30)}"`;
      if (r.left < 16 || r.right > innerWidth - 16) out.push(`${what} is too close to the edge`);
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth && !el.matches(".number")) out.push(`${what} overflows its box`);
      if (phone && el.matches("button, nav a, label:has(input)") && tall < 44) out.push(`${what} is only ${Math.round(tall)}px tall`);
    }
    return out;
  });
  expect.soft(problems, name).toEqual([]);
}

for (const theme of ["light", "dark"] as const)
  test.describe(theme, () => {
    test.use({ colorScheme: theme, contextOptions: { reducedMotion: "reduce" } });

    test("the daily game", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page, EVENING + 2 * DAY);
      await page.goto("./#/pulse");
      await expect(page.getByRole("button", { name: "Start the clock" })).toBeEnabled();
      await shot("70-pulse");
      await page.keyboard.press("Enter");
      await page.clock.runFor(3100);
      await expect(page.locator(".count-in")).toHaveCount(0);
      await shot("71-pulse-playing");
      for (const key of ["1", "2", "3", "1", "2", "3", "4", "1"]) {
        await page.keyboard.press(key);
        await page.clock.runFor(2100);
      }
      await page.keyboard.press("1");
      await shot("72-pulse-answered");
      await page.clock.runFor(62_000);
      await expect(page.locator(".again")).toBeVisible();
      await shot("73-pulse-score");
      const code = await page.evaluate(() => new Promise<string>((done) => {
        const open = indexedDB.open("anatomy-revision");
        open.onsuccess = () => {
          const get = open.result.transaction("kv").objectStore("kv").get("pulse");
          get.onsuccess = () => {
            open.result.close();
            done(Object.values(get.result.days as Record<string, { sum: string }>)[0]!.sum);
          };
        };
      }));
      await page.goto(`./#/pulse/2026-12-25/${code}zz_0f0h0k1n0m0j11${"0h".repeat(9)}`.replace("_", "z"));
      await expect(page.getByRole("heading", { name: "Them" })).toBeVisible();
      await shot("74-pulse-compared");
    });

    test("first visit, questions, quiz and finish", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      const press = presser(page, "keyboard", false);
      await open(page);
      await shot("01-today-first-visit");
      await page.keyboard.press("Enter");
      await shot("02-question");
      await press("show");
      await shot("03-answer");
      await press("knew");
      await answer(page, press, 4);
      await page.keyboard.press("Escape");
      await shot("04-today-interrupted");
      await page.keyboard.press("Enter");
      const [, total] = await position(page);
      await answer(page, press, total - 5);
      await shot("05-quiz-question");
      let right = false;
      let wrong = false;
      while (await page.locator(".quiz").count()) {
        const [n] = await position(page);
        await press("option");
        const ok = (await page.locator(".verdict h2").textContent()) === "Correct";
        if (ok && !right) await shot("06-quiz-right");
        if (!ok && !wrong) await shot("07-quiz-wrong");
        right ||= ok;
        wrong ||= !ok;
        await press("next");
        await expect(page.locator(".count")).toHaveText(`${n + 1} of ${total}`);
      }
      await answer(page, press);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");
      await shot("08-finished");
      await page.keyboard.press("Escape");
      await shot("09-today-finished");
    });

    test("an update is ready", async ({ page, baseURL }, info) => {
      await installed(page);
      await publish(page, baseURL!);
      const button = page.getByRole("button", { name: "Update ready, tap to refresh" });
      for (const [name, link] of [["13-update-about", "About"], ["14-update-today", "Today"], ["15-update-practice", "Practice"], ["16-update-progress", "Progress"]] as const) {
        await page.getByRole("link", { name: link, exact: true }).click();
        await expect(button).toBeVisible();
        await look(page, name, info.project.name, theme);
      }
    });

    test("a muscle card, a part-filled body map and About", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      const has = (id: string) => cards.some((c) => c.id === id);
      const muscles = ["deltoid", "trapezius", "pectoralis-major", "biceps-brachii", "gluteus-maximus", "hamstrings", "rectus-abdominis", "gastrocnemius", "quadriceps"].map((m) => `msk:${m}`).filter(has);
      const rest = cards.map((c) => c.id).filter((id) => !muscles.includes(id)).slice(0, 30);
      await importOld(page, oldProgress(rest, EVENING + 9 * DAY));
      // Only the muscles are due, so they make up the session.
      await importOld(page, oldProgress(muscles, EVENING - DAY));
      await expect(page.getByText(/Brought in 9 cards/)).toBeVisible();
      await page.getByRole("link", { name: "About" }).click();
      await shot("10-about");
      await page.getByRole("link", { name: "Today" }).click();
      await page.keyboard.press("Enter");
      for (let i = 0; i < muscles.length; i++) {
        await page.keyboard.press("Space");
        if ((await nameOnBack(page)) === "Deltoid") await shot("11-muscle-answer");
        await page.keyboard.press("2");
      }
      await page.keyboard.press("Escape");
      await expect(page.getByLabel(/^Front view of the body\. \d+ body cards learnt and \d+ met/)).toBeVisible();
      await shot("12-body-map-filling");
    });

    test("Progress and Practice: empty, part-filled and finished", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      const go = (name: string) => page.getByRole("link", { name, exact: true }).click();
      await seedStage1(page);
      await open(page, STAGE_1_LATER);
      await go("Progress");
      await shot("20-progress-part-filled");
      await page.locator(".detail").evaluate((e) => innerWidth < 900 && document.getElementById("app")!.scrollBy(0, e.getBoundingClientRect().top - 10));
      await shot("21-progress-strength");
      await page.getByRole("heading", { name: "Missed most" }).evaluate((e) => document.getElementById("app")!.scrollBy(0, e.getBoundingClientRect().top - 80));
      await shot("22-progress-missed-most");
      await page.getByRole("heading", { name: "Move your progress" }).evaluate((e) => document.getElementById("app")!.scrollBy(0, e.getBoundingClientRect().top - 80));
      await shot("23-progress-move");
      await go("Practice");
      await shot("24-practice");
      await subject(page, "A bit of everything");
      await shot("24-practice-everything");
      await subject(page, "Cardiorespiratory");
      await shot("24-practice-subject");
      await page.getByRole("button", { name: "Choose cards" }).click();
      await page.getByRole("checkbox").first().check({ force: true });
      await shot("25-practice-topics");
      await page.getByRole("button", { name: /^Use / }).click();
      await shot("25-practice-one-topic");
      await page.keyboard.press("c");
      await shot("26-round-flashcard");
      await page.keyboard.press("Space");
      await shot("26-round-flashcard-answer");
      await page.keyboard.press("Space");
      await page.keyboard.press("Space");
      await page.keyboard.press("1");
      await answer(page, presser(page, "keyboard", false));
      await shot("27-round-results");
      await page.clock.setSystemTime(STAGE_1_LATER + 600_000);
      await importOld(page, progressFile(cards, STAGE_1_LATER, { last: STAGE_1_LATER + 540_000 }));
      await page.evaluate(() => document.getElementById("app")!.scrollTo(0, 0));
      await expect(page.locator(".whole h2")).toHaveText(/^All \d+ core cards learnt$/);
      await shot("28-progress-finished");
      await go("Today");
      await shot("29-today-all-learnt");
    });

    test("Progress before anything is answered, and questions in every subject's colour", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.getByRole("link", { name: "Progress" }).click();
      await shot("30-progress-empty");
      for (const deck of ["Foundations", "Musculoskeletal", "Neuro", "Cardiorespiratory"] as const) {
        await subject(page, deck);
        await page.keyboard.press("q");
        await shot(`31-${deck.toLowerCase()}-question`);
        await page.keyboard.press("1");
        await shot(`32-${deck.toLowerCase()}-answer`);
        await page.keyboard.press("Escape");
      }
    });

    test("guides, a card, search and Label it", async ({ page }, info) => {
      test.slow(); // many screens, each checked for accessibility
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await seedStage1(page);
      await open(page, STAGE_1_LATER);
      await page.getByRole("link", { name: "Guides" }).click();
      await shot("40-guides");
      const guides = [["shoulder", "Shoulder"], ["reflex", "Reflexes, dermatomes and myotomes"], ["haemo", "Cardiac cycle and blood pressure"], ["movement", "Movements"], ["system", "Nervous system divisions"]] as const;
      for (const [id, name] of guides) {
        await page.goto(`./#/guide/${id}`);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
        await shot(`41-guide-${id}`);
        for (const [part, heading] of [["together", "How they work together"], ["mix", "Easily mixed up"]] as const) {
          await page.getByRole("heading", { name: heading }).evaluate((e) => document.getElementById("app")!.scrollBy(0, e.getBoundingClientRect().top - 80));
          await page.waitForTimeout(150);
          await shot(`42-guide-${id}-${part}`);
        }
      }
      await page.goto("./#/guide/lowerbone");
      await page.locator(".word-look").first().click();
      await expect(page.locator(".looked:popover-open")).toBeVisible();
      await shot("42-word");
      for (const kind of ["bumps", "joints", "forces", "movement", "trabecula"]) {
        await page.goto(`./#/glossary/${kind}`);
        await expect(page.locator(".meanings li").first()).toBeVisible();
        await shot(`46-glossary-${kind}`);
      }
      await page.goto("./#/guide/shoulder/msk:deltoid");
      await expect(page.getByRole("dialog")).toBeVisible();
      await shot("43-card");
      await page.keyboard.press("Escape");
      await page.keyboard.press("/");
      await page.getByRole("combobox").fill("nerve");
      await shot("44-search");
      await page.keyboard.press("Escape");
      await page.keyboard.press("l");
      const done = new Set<string>();
      const [, total] = await position(page);
      for (let n = 1; n <= total && done.size < 2; n++) {
        await expect(page.locator(".count")).toHaveText(`${n} of ${total}`);
        const kind = (await page.locator(".by-tap").count()) ? "tap" : "name";
        if (!done.has(kind)) await shot(`45-label-${kind}`);
        if (kind === "tap") {
          await page.keyboard.press("n");
          if (!done.has(kind)) await shot("46-label-numbers");
        }
        await page.keyboard.press("2");
        await expect(page.locator(".verdict h2")).toBeVisible();
        if (!done.has(kind)) await shot(`47-label-${kind}-answer`);
        done.add(kind);
        await page.keyboard.press("Enter");
      }
    });

    for (const k of cases.keys()) test(`case ${k + 1}, step by step`, async ({ page }, info) => {
      test.slow();
      const shot = (name: string) => look(page, name, info.project.name, theme);
      const press = presser(page, "keyboard", false);
      await open(page);
      await page.goto("./#/cases");
      await expect(page.locator(".case-list")).not.toHaveCount(0);
      if (!k) await shot("60-cases");
      await expect(page.locator(".case-list button")).toHaveCount(cases.length);
      await page.locator(".case-list button").nth(k).click();
      const [, all] = await position(page);
      for (let n = 1; n <= all; n++) {
        await expect(page.locator(".count")).toHaveText(`${n} of ${all}`);
        await expect(page.locator(".case:not(.answered)")).toBeVisible();
        await shot(`61-case-${k + 1}-${n}a`);
        await decide(page, press);
        await shot(`61-case-${k + 1}-${n}b`);
        await press("next");
      }
      await expect(page.locator(".chain")).toBeVisible();
      await shot(`61-case-${k + 1}-end`);
    });

    test("conditions", async ({ page }, info) => {
      test.slow();
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.goto("./#/conditions");
      await expect(page.locator(".covers")).toBeVisible();
      await shot("65-conditions");
      const ids = await page.locator(".cover").evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
      for (const [i, id] of ids.entries()) {
        await page.goto(`./${id}`);
        await expect(page.locator(".tabs")).toBeVisible();
        for (const [n, name] of ["signs", "tests", "grade", "treat", "rehab"].entries()) {
          await page.locator(".tabs button").nth(n).click();
          await expect(page.locator(".tabs button").nth(n)).toHaveAttribute("aria-pressed", "true");
          await shot(`66-condition-${i + 1}-${n + 1}-${name}`);
        }
      }
    });

    test("a joint in full, open and covered", async ({ page }, info) => {
      test.slow();
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.goto("./#/guide/knee");
      await page.locator(".in-full").scrollIntoViewIfNeeded();
      await shot("67-joint-link");
      for (let n = 1; n <= 8; n++) {
        await page.goto(`./#/joint/joint:knee/${n}`);
        await expect(page.locator("h2")).toBeVisible();
        await shot(`68-joint-${n}`);
        await page.getByRole("button", { name: "Cover the answers" }).click();
        await shot(`68-joint-${n}-covered`);
      }
      await page.goto("./#/joint/joint:knee/9");
      await expect(page.locator(".ending")).toBeVisible();
      await shot("68-joint-9-finish");
    });

    test("the shoulder in full, with its extra chapters", async ({ page }, info) => {
      test.slow();
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      for (let n = 1; n <= 11; n++) {
        await page.goto(`./#/joint/joint:shoulder/${n}`);
        await expect(page.locator("h2")).toBeVisible();
        await shot(`69-shoulder-${n}`);
      }
    });

    for (const [id, last] of [["wrist", 11], ["hand", 11], ["hip", 12]] as const)
      test(`the ${id} in full`, async ({ page }, info) => {
        test.slow();
        const shot = (name: string) => look(page, name, info.project.name, theme);
        await open(page);
        for (let n = 1; n <= last; n++) {
          await page.goto(`./#/joint/joint:${id}/${n}`);
          await expect(page.locator("h2")).toBeVisible();
          await shot(`70-${id}-${n}`);
        }
      });

    test("Diagnose, from the hand to getting better", async ({ page, hasTouch }, info) => {
      test.slow();
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.goto("./#/diagnose");
      await expect(page.locator(".hand3d")).toHaveClass(/live/, { timeout: BODY_WAIT });
      await shot("71-diagnose-1-where");
      await tap(page.getByRole("button", { name: /from a list/ }), hasTouch);
      await page.getByLabel("Which part?").selectOption("Ring finger");
      await page.getByLabel("Where on it?").selectOption("Base of the ring finger, palm side");
      await tap(page.getByRole("button", { name: "Choose this" }), hasTouch);
      await shot("71-diagnose-2-spot");
      await tap(page.getByRole("button", { name: "This is the spot" }), hasTouch);
      await tap(page.getByRole("button", { name: "None of these" }), hasTouch);
      await shot("71-diagnose-3-start");
      await tap(page.getByRole("button", { name: /A sudden pull/ }), hasTouch);
      await tap(page.getByRole("button", { name: "Not sure" }), hasTouch);
      await page.getByRole("slider").fill("60");
      await shot("71-diagnose-4-angle");
      await tap(page.getByRole("button", { name: "It hurts most here" }), hasTouch);
      await tap(page.getByRole("button", { name: /^Crimps/ }), hasTouch);
      await tap(page.getByRole("button", { name: "None of these" }), hasTouch);
      await shot("71-diagnose-5-fits");
      await tap(page.locator(".likely a").first(), hasTouch);
      await shot("71-diagnose-6-cause");
      await tap(page.getByRole("button", { name: "Get better" }), hasTouch);
      await shot("71-diagnose-7-better");
    });

    test("games and Quiz me", async ({ page }, info) => {
      test.slow();
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.goto("./#/games");
      await expect(page.locator(".game-list")).toBeVisible();
      await shot("70-games");
      for (const [game, set, first] of [
        ["Match", "Muscles and their nerves", "1"],
        ["Blitz", "Lung volumes", "1"],
        ["Sort it", "Leg muscles by nerve", "3"],
        ["In order", "Blood from lungs to body", "2"],
      ] as const) {
        const id = game.toLowerCase().replace(" ", "-");
        await page.goto("./#/games");
        await page.locator("section", { has: page.getByRole("heading", { name: game }) }).getByRole("button", { name: set }).click();
        await expect(page.locator(".game")).toBeVisible();
        await shot(`71-${id}`);
        await page.keyboard.press(first);
        await shot(`72-${id}-going`);
        if (game === "Blitz") {
          // Without the clock from the start, so the end can be reached.
          await page.keyboard.press("Escape");
          await page.locator("section", { has: page.getByRole("heading", { name: game }) }).getByRole("button", { name: set }).click();
        }
        if (game === "Match") await page.keyboard.press("Backspace");
        if (game === "Sort it") for (let i = 1; !(await page.locator(".answered").count()); i++) await page.keyboard.press(String((i % 4) + 1));
        else await play(page, "keyboard", false);
        await shot(`73-${id}-end`);
      }
      await page.goto("./#/viva");
      await expect(page.getByRole("button", { name: /^Start/ })).toBeVisible();
      await shot("80-quiz-me-alone");
      await page.keyboard.press("Enter");
      await shot("81-quiz-me-alone-covered");
      await page.keyboard.press("Space");
      await page.keyboard.press("a");
      await shot("82-quiz-me-alone-lifted");
      await page.keyboard.press("Space");
      await page.keyboard.press("2");
      await expect(page.locator(".count")).toHaveText("2 of 6");
      await page.keyboard.press("z");
      await expect(page.getByRole("status").filter({ hasText: "Answer taken back" })).toHaveCount(1);
      await shot("82-quiz-me-alone-undone");
      await page.goto("./#/viva");
      await page.getByRole("radio", { name: "Someone's with me" }).check({ force: true });
      for (const seat of ["Side by side", "Opposite each other"]) {
        const id = seat.split(" ")[0]!.toLowerCase();
        await page.goto("./#/viva");
        await expect(page.getByRole("button", { name: /^Start/ })).toBeVisible();
        const choice = page.getByRole("radio", { name: seat });
        const phone = !!(await choice.count()); // only a phone can lie flat between two people
        if (!phone && id !== "side") continue;
        if (phone) await choice.check({ force: true });
        await shot(`80-quiz-me-${id}`);
        await page.getByRole("button", { name: /^Start/ }).click();
        await shot(`81-quiz-me-${id}-covered`);
        await page.keyboard.press("Space");
        await shot(`82-quiz-me-${id}-lifted`);
        for (let n = 1; n <= 6; n++) {
          await expect(page.locator(".count")).toHaveText(`${n} of 6`);
          if (n > 1) await page.keyboard.press("Space");
          await page.keyboard.press(n % 3 ? "2" : "1");
        }
      }
      await shot("83-quiz-me-results");
    });

    test("Mix-ups", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.goto("./#/practice");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Practice");
      await page.keyboard.press("x");
      const done = new Set<string>();
      for (let n = 1; n <= 8; n++) {
        await expect(page.locator(".count")).toHaveText(`${n} of 8`);
        if (n === 1) await shot("85-mix-ups-beside");
        if (n <= 4) await page.keyboard.press("Space");
        if (n === 1) await shot("86-mix-ups-asking");
        await page.keyboard.press("1");
        const right = !!(await page.locator(".verdict .yes").count());
        if (!done.has(String(right))) await shot(`87-mix-ups-${right ? "right" : "wrong"}`);
        done.add(String(right));
        await page.keyboard.press("Enter");
      }
      await shot("88-mix-ups-results");
    });

    test("the atlas", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      for (const [name, hash] of [["50-atlas", ""], ["51-atlas-shoulder", "/shoulder"], ["52-atlas-deltoid", "/shoulder/msk:deltoid"], ["53-atlas-brain", "/brain"], ["54-atlas-heart", "/heart"], ["55-atlas-lungs", "/lungs"]] as const) {
        await page.goto(`./#/atlas${hash}`);
        await expect(page.locator(".stage.ready .tag").first()).toBeVisible({ timeout: BODY_WAIT });
        await page.waitForTimeout(700);
        await shot(name);
      }
    });

    test("every card's answer fits", async ({ page }) => {
      test.skip(theme === "dark", "Layout is the same in both themes");
      await open(page);
      // Longest term, longest answer, and everything the learner could meet with a table.
      const s = [...cards].sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length).slice(0, 12);
      const long = [...cards].sort((a, b) => Math.max(...b.term.split(" ").map((w) => w.length)) - Math.max(...a.term.split(" ").map((w) => w.length))).slice(0, 12);
      const ids = [...new Set([...s, ...long].map((c) => c.id))];
      await importOld(page, oldProgress(ids, EVENING - DAY));
      await page.getByRole("link", { name: "Today" }).click();
      await page.keyboard.press("Enter");
      for (let i = 0; i < ids.length; i++) {
        await page.keyboard.press("Space");
        const spill = await page.evaluate(() => {
          const h = document.querySelector("h1")!.getBoundingClientRect();
          const footer = document.querySelector("footer")!.getBoundingClientRect();
          const app = document.getElementById("app")!;
          app.scrollTo(0, 1e6);
          const last = [...document.querySelectorAll("article > *")].at(-1)!.getBoundingClientRect();
          const f2 = document.querySelector("footer")!.getBoundingClientRect();
          app.scrollTo(0, 0);
          return { right: h.right > innerWidth - 16, sideways: app.scrollWidth > app.clientWidth, hidden: last.bottom > f2.top + 1, footer: footer.bottom > innerHeight + 1 };
        });
        expect.soft(spill, await page.locator("h1").innerText()).toEqual({ right: false, sideways: false, hidden: false, footer: false });
        await page.keyboard.press("2");
      }
    });
  });
