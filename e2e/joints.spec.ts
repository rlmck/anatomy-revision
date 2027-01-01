import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { open, tap, test } from "./helpers";

interface Item { n: string; t: string; pin?: number[] }
interface Block { hide?: "all" | "text" | "none"; pic?: string; items?: Item[]; rows?: { h: string; c: string[] }[] }
interface Joint { id: string; name: string; title?: string; topic: string; what: { t: string }; chapters: { tab: string; h: string; extra?: boolean; intro?: { t: string }; note?: { t: string }; blocks: Block[] }[] }
const { list } = JSON.parse(readFileSync("content/joints.json", "utf8")) as { list: Joint[] };
const said = (page: Page) => page.locator("main").innerText();
const veil = (page: Page) => page.getByRole("button", { name: "Cover the answers" });

test("every chapter of a joint says all it should, with its sources, and fits", async ({ page }) => {
  await open(page);
  for (const j of list)
    for (const [i, c] of j.chapters.entries()) {
      await page.goto(`./#/joint/${j.id}/${i + 1}`);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(c.h);
      const text = await said(page);
      for (const b of c.blocks) {
        for (const x of b.items ?? []) for (const t of [x.n, x.t]) expect.soft(text, c.tab).toContain(t);
        for (const r of b.rows ?? []) for (const t of [r.h, ...r.c]) expect.soft(text, c.tab).toContain(t);
      }
      for (const f of [c.intro, c.note]) if (f) expect.soft(text).toContain(f.t);
      expect.soft(await page.locator(".source a").count(), c.tab).toBeGreaterThan(0);
      expect.soft(await page.locator(".knowing li .swatch[style]").count(), c.tab).toBe(c.blocks.flatMap((b) => b.items ?? []).filter((x) => x.pin).length);
      expect.soft(await page.evaluate(() => [...document.querySelectorAll("#app *")].filter((e) => !e.closest(".sr, .top") && e.getBoundingClientRect().right > innerWidth + 1).length), `${c.tab} runs off the side`).toBe(0);
      // A picture can still be on its way on a slow machine. One that's broken never gets a width.
      await expect.poll(() => page.locator(".chart img").evaluateAll((all) => all.every((x) => (x as HTMLImageElement).naturalWidth > 0)), `${c.tab} has its pictures`).toBe(true);
    }
});

test("covering a chapter takes every answer off the page, and a tap brings one back", async ({ page, hasTouch }) => {
  await open(page);
  for (const j of list)
    for (const [i, c] of j.chapters.entries()) {
      await page.goto(`./#/joint/${j.id}/${i + 1}`);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(c.h);
      await tap(veil(page), hasTouch);
      await expect(page.getByText(/^Say each one to yourself/)).toBeVisible();
      // What a screen reader would be told counts as well, so this looks at all of the markup.
      const all = await page.locator("main").innerHTML();
      // The line under the title says what type of joint it is.
      expect.soft(all, j.name).not.toContain(j.what.t);
      const plain = await page.locator(".told-of").evaluate((e) => [e.textContent, ...[...e.querySelectorAll("[aria-label], [alt]")].map((x) => x.getAttribute("aria-label") ?? x.getAttribute("alt"))].join(" "));
      for (const b of c.blocks) {
        for (const x of b.items ?? []) {
          // Advice on when to be seen stays on show.
          if (b.hide === "none") expect.soft(plain, c.tab).toContain(x.t);
          else expect.soft(all, c.tab).not.toContain(x.t);
          if (b.hide === "all" && b.pic) expect.soft(plain, `${c.tab}: ${x.n}`).not.toContain(x.n);
        }
        for (const r of b.rows ?? []) for (const t of r.c) expect.soft(await page.locator("td", { hasText: t }).count(), `${c.tab}: ${t}`).toBe(0);
      }
    }
  const j = list[0]!;
  const at = j.chapters.findIndex((c) => c.blocks[0]!.pic);
  const x = j.chapters[at]!.blocks[0]!.items![0]!;
  await page.goto(`./#/joint/${j.id}/${at + 1}`);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(j.chapters[at]!.h);
  await tap(veil(page), hasTouch);
  // A tap on the picture itself, on the part the first row is about.
  const chart = page.locator(".chart").first();
  await expect(chart.locator("canvas")).toHaveAttribute("data-ready", "-1");
  await chart.scrollIntoViewIfNeeded();
  const box = (await chart.boundingBox())!;
  const [px, py] = [box.x + x.pin![0]! * box.width, box.y + x.pin![1]! * box.height];
  await (hasTouch ? page.touchscreen.tap(px, py) : page.mouse.click(px, py));
  await expect(page.locator("main")).toContainText(x.t);
  await expect(page.locator(".knowing li button").first()).toHaveAttribute("aria-pressed", "true");
  await expect(chart.locator("canvas")).toHaveAttribute("data-ready", "0");
  await expect(page.locator(".knowing figcaption b").first()).toHaveText(x.n);
  await expect(page.getByText("1 of", { exact: false }).last()).toBeVisible();
  await page.getByRole("button", { name: "Uncover all" }).click();
  await expect(page.getByText(/^Say each one/)).toHaveCount(0);
});

test("a joint ends with a finish, and its guide says it's been read", async ({ page, hasTouch, isMobile }) => {
  await open(page);
  // One with extras can also be finished after the course's own chapters.
  const extras = list.find((x) => x.chapters.some((c) => c.extra))!;
  await page.goto(`./#/joint/${extras.id}/${extras.chapters.filter((c) => !c.extra).length}`);
  await tap(page.getByRole("button", { name: "Finish here" }), hasTouch);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(`That's the whole ${extras.name.toLowerCase()}`);
  const j = list[0]!;
  await page.goto(`./#/joint/${j.id}/${j.chapters.length}`);
  await tap(isMobile ? page.getByRole("button", { name: "Finish" }).first() : page.locator(".onward"), hasTouch);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(`That's the whole ${j.name.toLowerCase()}`);
  await tap(page.getByRole("button", { name: /^Back to the/ }), hasTouch);
  await expect(page.locator(".in-full")).toContainText("Read to the end");
  await page.goBack();
  await tap(page.getByRole("button", { name: "Start again from the first chapter" }), hasTouch);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(j.chapters[0]!.h);
});

test("a joint is reached from its guide and from search, and keeps its chapter", async ({ page, hasTouch, isMobile }) => {
  const j = list[0]!;
  await open(page);
  await page.goto(`./#/guide/${j.topic}`);
  await tap(page.locator(".in-full a"), hasTouch);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${j.name} joint`);
  if (isMobile) await page.getByRole("combobox", { name: "Chapter" }).selectOption("4");
  else await page.keyboard.press("5");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(j.chapters[4]!.h);
  await page.locator(".anatomy .chip").first().click();
  await expect(page.locator(".card-sheet")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(j.chapters[4]!.h);
  await page.goto("./#/");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("combobox").fill(`${j.name} joint in full`);
  await page.getByRole("option").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${j.name} joint`);
});

test("a guide with two joints leads to each, by its own name", async ({ page, hasTouch }) => {
  await open(page);
  const both = list.filter((j) => j.topic === "arm");
  expect(both.length).toBe(2);
  for (const [i, j] of both.entries()) {
    await page.goto("./#/guide/arm");
    await tap(page.locator(".in-full a").nth(i), hasTouch);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(j.title ?? `${j.name} joint`);
  }
});

test("chapters beyond the course say so, and the course's don't", async ({ page, isMobile }) => {
  await open(page);
  for (const j of list) {
    const course = j.chapters.filter((c) => !c.extra).length;
    for (const i of [course - 1, course]) {
      const c = j.chapters[i];
      if (!c) continue;
      await page.goto(`./#/joint/${j.id}/${i + 1}`);
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(c.h);
      await expect(page.getByText("Extra to the course.")).toHaveCount(c.extra ? 1 : 0);
      if (isMobile) await expect(page.locator(".turner option").nth(i)).toHaveText(c.extra ? `Extra: ${c.tab}` : `${course} of ${course}: ${c.tab}`);
    }
  }
});
