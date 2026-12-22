import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { answer, cards, DAY, EVENING, importOld, oldProgress, open, position, presser, progressFile, seedStage1, STAGE_1_LATER, test } from "./helpers";

/** Accessibility, layout and a picture of each screen, in both themes. Pictures land in test-results/screens. */
async function look(page: Page, name: string, project: string, theme: string) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  await page.screenshot({ path: `test-results/screens/${name}-${project}-${theme}.png` });
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect.soft(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), name).toEqual([]);

  const problems = await page.evaluate(() => {
    const out: string[] = [];
    const wide = document.documentElement.scrollWidth - innerWidth;
    if (wide > 0) out.push(`scrolls sideways by ${wide}px`);
    const phone = innerWidth < 900;
    for (const el of document.querySelectorAll<HTMLElement>("button, nav a, label:has(input), h1, h2, p, td, li, .count")) {
      const r = el.getBoundingClientRect();
      if (!r.width || el.closest(".sr") || el.matches(".sr, .labs *")) continue;
      const what = `${el.tagName.toLowerCase()} "${el.textContent!.trim().slice(0, 30)}"`;
      if (r.left < 16 || r.right > innerWidth - 16) out.push(`${what} is too close to the edge`);
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) out.push(`${what} overflows its box`);
      if (phone && el.matches("button, nav a, label:has(input)") && r.height < 44) out.push(`${what} is only ${Math.round(r.height)}px tall`);
    }
    return out;
  });
  expect.soft(problems, name).toEqual([]);
}

for (const theme of ["light", "dark"] as const)
  test.describe(theme, () => {
    test.use({ colorScheme: theme, contextOptions: { reducedMotion: "reduce" } });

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
      await answer(page, press, total - 7);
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
        if (n < total) await expect(page.locator(".count")).toHaveText(`${n + 1} of ${total}`);
        else break;
      }
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("That's today done");
      await shot("08-finished");
      await page.keyboard.press("Escape");
      await shot("09-today-finished");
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
        if ((await page.getByRole("heading", { level: 1 }).textContent()) === "Deltoid") await shot("11-muscle-answer");
        await page.keyboard.press("2");
      }
      await page.keyboard.press("Escape");
      await expect(page.locator(".map")).toContainText("3 of");
      await shot("12-body-map-filling");
    });

    test("Progress and Practise: empty, part-filled and finished", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      const go = (name: string) => page.getByRole("link", { name, exact: true }).click();
      await seedStage1(page);
      await open(page, STAGE_1_LATER);
      await go("Progress");
      await shot("20-progress-part-filled");
      await page.locator(".detail").evaluate((e) => scrollTo(0, innerWidth < 900 ? e.getBoundingClientRect().top + scrollY - 10 : 0));
      await shot("21-progress-strength");
      await page.getByRole("heading", { name: "Missed most" }).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 10));
      await shot("22-progress-missed-most");
      await page.getByRole("heading", { name: "Move your progress" }).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 10));
      await shot("23-progress-move");
      await go("Practise");
      await shot("24-practise");
      await page.getByRole("radio", { name: "Cardiorespiratory" }).check({ force: true });
      await page.getByRole("checkbox").first().check();
      await shot("25-practise-topics");
      await page.keyboard.press("c");
      await shot("26-round-flashcard");
      await page.keyboard.press("Space");
      await page.keyboard.press("1");
      await answer(page, presser(page, "keyboard", false));
      await shot("27-round-results");
      await page.clock.setSystemTime(STAGE_1_LATER + 600_000);
      await importOld(page, progressFile(cards, STAGE_1_LATER, { last: STAGE_1_LATER + 540_000 }));
      await page.evaluate(() => scrollTo(0, 0));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^All \d+ core cards learnt$/);
      await shot("28-progress-finished");
      await go("Today");
      await shot("29-today-all-learnt");
    });

    test("Progress before anything is answered, and questions in every subject's colour", async ({ page }, info) => {
      const shot = (name: string) => look(page, name, info.project.name, theme);
      await open(page);
      await page.getByRole("link", { name: "Progress" }).click();
      await shot("30-progress-empty");
      for (const deck of ["Foundations", "Musculoskeletal", "Neuro", "Cardiorespiratory"]) {
        await page.getByRole("link", { name: "Practise" }).click();
        await page.getByRole("radio", { name: deck }).check({ force: true });
        await page.keyboard.press("q");
        await shot(`31-${deck.toLowerCase()}-question`);
        await page.keyboard.press("1");
        await shot(`32-${deck.toLowerCase()}-answer`);
        await page.keyboard.press("Escape");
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
          const h = document.querySelector("h1 span")!.getBoundingClientRect();
          const footer = document.querySelector("footer")!.getBoundingClientRect();
          scrollTo(0, 1e6);
          const last = [...document.querySelectorAll("article > *")].at(-1)!.getBoundingClientRect();
          const f2 = document.querySelector("footer")!.getBoundingClientRect();
          scrollTo(0, 0);
          return { right: h.right > innerWidth - 16, sideways: document.documentElement.scrollWidth > innerWidth, hidden: last.bottom > f2.top + 1, footer: footer.bottom > innerHeight + 1 };
        });
        expect.soft(spill, await page.locator("h1").innerText()).toEqual({ right: false, sideways: false, hidden: false, footer: false });
        await page.keyboard.press("2");
      }
    });
  });
