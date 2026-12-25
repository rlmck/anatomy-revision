import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { cases, decide, open, presser, test, tap } from "./helpers";

interface Fact { t: string }
interface Condition { id: string; name: string; pic: string; case?: string; what: Fact; tells: Fact[]; tests: Fact[]; flags: Fact[]; grades: { fig?: string; list: { h: string; t: string }[] }; treat: Fact[]; stages: { h: string; ex: { x: string; d?: string }[] }[] }
const { list } = JSON.parse(readFileSync("content/conditions.json", "utf8")) as { list: Condition[] };
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const tab = (page: Page, name: string) => page.locator(".tabs button", { hasText: name });

test("cases flip to conditions and back, and Back returns to the list", async ({ page }) => {
  await open(page);
  await page.goto("./#/cases");
  await page.getByRole("radio", { name: "Conditions" }).check({ force: true });
  await expect(h1(page)).toHaveText("Conditions");
  await expect(page.locator(".covers li")).toHaveCount(list.length);
  await page.getByRole("link", { name: "Knee osteoarthritis" }).click();
  await expect(h1(page)).toHaveText("Knee osteoarthritis");
  await page.goBack();
  await expect(h1(page)).toHaveText("Conditions");
  // Going back returns to where the list was scrolled to, which can leave the switch behind the bar at the top.
  await page.locator("#app").evaluate((e) => e.scrollTo(0, 0));
  await page.getByRole("radio", { name: "Cases" }).check({ force: true });
  await expect(h1(page)).toHaveText("Patient cases");
});

test("every condition says all it should, with its sources", async ({ page }) => {
  await open(page);
  for (const c of list) {
    await page.goto(`./#/condition/${c.id}`);
    await expect(h1(page)).toHaveText(c.name);
    const has = async (name: string, all: string[]) => {
      await tab(page, name).click();
      await expect(tab(page, name)).toHaveAttribute("aria-pressed", "true");
      const said = await page.locator("main").textContent();
      for (const t of all) expect.soft(said, `${c.name}, ${name}`).toContain(t);
      expect.soft(await page.locator(".source a").count(), `${c.name}, ${name}`).toBeGreaterThan(0);
    };
    await has("Signs", [c.what, ...c.tells, ...c.flags].map((f) => f.t));
    await has("Tests", c.tests.map((f) => f.t));
    await has("Grade", c.grades.list.map((g) => g.t));
    if (c.grades.fig)
      // Each grade has a drawing of its own.
      expect.soft(new Set(await page.locator(".grading button").evaluateAll(async (all) => {
        const seen: string[] = [];
        for (const b of all as HTMLElement[]) {
          b.click();
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
          seen.push(document.querySelector(".grade-drawing")!.outerHTML);
        }
        return seen;
      })).size, c.name).toBe(c.grades.list.length);
    await has("Treat", c.treat.map((f) => f.t));
    await has("Rehab", c.stages.flatMap((s) => s.ex.flatMap((e) => [e.x, e.d ?? ""])));
  }
});

test("a condition never gives away a case that hasn't been done", async ({ page, hasTouch }) => {
  test.slow();
  const c = list.find((x) => x.case)!;
  const it = cases.find((x) => x.id === c.case)!;
  await open(page);
  for (const x of list) {
    await page.goto(`./#/condition/${x.id}`);
    await expect(h1(page)).toHaveText(x.name);
    for (const k of cases) expect(await page.locator("body").textContent()).not.toContain(k.title);
  }
  // Once it's been worked out, each leads to the other.
  await page.goto("./#/cases");
  await tap(page.locator(".case-list button", { hasText: it.title }), hasTouch);
  const press = presser(page, "keyboard", false);
  for (let n = 0; n < it.steps.length; n++) {
    await expect(page.locator(".case:not(.answered)")).toBeVisible();
    await expect(page.locator(".chip.about")).toHaveCount(0);
    await decide(page, press);
    await press("next");
  }
  await tap(page.locator(".chip.about"), hasTouch);
  await expect(h1(page)).toHaveText(c.name);
  await tap(page.getByRole("button", { name: it.title }), hasTouch);
  await expect(page.locator(".case:not(.answered)")).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(h1(page)).toHaveText("Patient cases");
  await expect(page.locator(".case-list button", { hasText: it.title })).toContainText("Done");
});

test("conditions can be searched for, and read with a keyboard", async ({ page, hasTouch }) => {
  test.skip(!!hasTouch, "The laptop has the keyboard");
  await open(page);
  await page.keyboard.press("/");
  await page.keyboard.type("lateral epicondylitis");
  await expect(page.locator("#found li").first()).toContainText("Tennis elbow");
  await page.locator("#found li", { hasText: "Condition" }).first().click();
  await expect(h1(page)).toHaveText("Tennis elbow");
  await page.keyboard.press("5");
  await expect(page.locator(".stages > li")).toHaveCount(3);
  await page.keyboard.press("ArrowLeft");
  await expect(tab(page, "Treat")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Conditions");
});
