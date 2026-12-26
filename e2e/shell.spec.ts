import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { cards, cases, open, test } from "./helpers";

const conditions = JSON.parse(readFileSync("content/conditions.json", "utf8")) as { list: unknown[] };

/** It should feel like an app: nothing scrolls that needn't, the bars never move, and it can't be pulled, pinched or pushed sideways. */
const box = (page: Page) =>
  page.evaluate(() => {
    const app = document.getElementById("app")!;
    const doc = document.scrollingElement!;
    return { down: app.scrollHeight - app.clientHeight, across: app.scrollWidth - app.clientWidth, page: [doc.scrollHeight - innerHeight, doc.scrollWidth - innerWidth], nav: document.querySelector("nav")?.getBoundingClientRect().y ?? null };
  });

const ROUTES = ["", "practice", "practice/msk", "practice/all", "viva", "atlas", "guides", "guide/shoulder", "guide/reflex", "guide/fascia", "cases", "conditions", "condition/cond:acl-tear", "joint/joint:knee", "joint/joint:knee/6", "joint/joint:shoulder/9", "joint/joint:shoulder/10", "joint/joint:wrist/2", "joint/joint:hand/5", "diagnose", "diagnose/pulley", "games", "progress", "about"];
/** With this much of the screen left once Android has drawn its own bars, these have to fit. */
const FIT = ["", "practice", "practice/msk", "practice/all", "viva", "atlas"];

test("the page never scrolls, the bars stay still, and short screens don't scroll at all", async ({ page, hasTouch }) => {
  if (hasTouch) await page.setViewportSize({ width: 412, height: 842 });
  await open(page);
  for (const route of ROUTES) {
    await page.goto(`./#/${route}`);
    await expect(page.locator("nav a[aria-current], .top a[aria-current]").first()).toBeVisible();
    await page.waitForTimeout(150);
    const at = await box(page);
    expect.soft([at.across, ...at.page], `${route}: sideways, or the page itself`).toEqual([0, 0, 0]);
    if (FIT.includes(route)) expect.soft(at.down, `${route} has to fit`).toBe(0);
    // A screen that scrolls by a few pixels has nothing worth scrolling to.
    if (at.down) expect.soft(at.down, `${route} scrolls for no reason`).toBeGreaterThan(40);
    await page.evaluate(() => (document.getElementById("app")!.scrollTo(0, 1e6), scrollTo(99, 1e6)));
    expect.soft((await box(page)).nav, `${route}: the bar moved`).toBe(at.nav);
    expect.soft(await page.evaluate(() => scrollX + scrollY), route).toBe(0);
  }
});

test("rows of cards wrap, so nothing is hidden off to the side", async ({ page }) => {
  await open(page);
  for (const route of ["guide/shoulder", "guide/brain"]) {
    await page.goto(`./#/${route}`);
    await expect(page.locator(".tiles").first()).toBeVisible();
    expect(await page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).length)).toBe(0);
  }
});

test("a pinch zooms the 3D body and nothing else, and there's nothing to pull down", async ({ page, browserName, hasTouch }) => {
  test.skip(browserName === "webkit", "Playwright can only pinch in Chromium");
  await open(page);
  const cdp = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  /** Two fingers moving apart in the middle of the screen, as a real hand sends them. */
  const pinch = async () => {
    const at = (d: number) => [{ x: width / 2 - d, y: height / 2, id: 0 }, { x: width / 2 + d, y: height / 2, id: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(30) });
    for (let d = 40; d <= 150; d += 10) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(d) });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(200);
  };
  const scale = () => page.evaluate(() => visualViewport!.scale);
  await pinch();
  expect(await scale()).toBe(1);
  // Nothing past the top of the page for a pull to reach.
  expect(await page.evaluate(() => [document.documentElement, document.getElementById("app")!].map((e) => getComputedStyle(e).overscrollBehaviorY))).toEqual(["none", "none"]);
  // A trackpad's pinch is a wheel with Ctrl held by the browser, not by a finger on the key.
  const stopped = (selector: string) => page.locator(selector).first().evaluate((e) => !e.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: -40, bubbles: true, cancelable: true })));
  expect(await stopped("h1")).toBe(true);
  // The same pinch does zoom once the rule against it is lifted, so this is really testing something.
  if (hasTouch) {
    await page.addStyleTag({ content: "html { touch-action: auto !important; }" });
    await page.waitForTimeout(300);
    await pinch();
    expect(await scale()).toBeGreaterThan(1.2);
  }
});

test("going back finds the same place in a list", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Guides" }).click();
  await page.locator(".cover").nth(14).click();
  await expect(page.locator(".page.guide h1")).toBeVisible();
  expect(await page.evaluate(() => document.getElementById("app")!.scrollTop)).toBe(0);
  await page.goBack();
  await expect(page.locator(".covers").first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.getElementById("app")!.scrollTop)).toBeGreaterThan(300);
});

test("the tabs are the page's colour, and so is the strip Android draws under them on plain pages", async ({ page, baseURL }) => {
  const width = page.viewportSize()!.width;
  await page.emulateMedia({ colorScheme: "light" });
  await open(page);
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", theme === "dark" ? /manifest-dark/ : /manifest\.web/);
    // A plain page, then one from each subject.
    for (const route of ["", "guide/movement", "guide/shoulder", "guide/reflex", "guide/haemo"]) {
      await page.goto(`./#/${route}`);
      const colours = () =>
        page.evaluate(() => {
          const c = document.createElement("canvas").getContext("2d")!;
          const hex = (v: string) => ((c.fillStyle = v), c.fillStyle as string);
          const root = getComputedStyle(document.documentElement);
          return { deck: document.documentElement.dataset.deck ?? "", paper: hex(root.getPropertyValue("--paper")), page: hex(root.backgroundColor), tabs: hex(getComputedStyle(document.querySelector("nav")!).backgroundColor) };
        });
      if (route) await expect.poll(async () => (await colours()).deck, route).not.toBe("");
      // On a laptop the tabs sit in the bar along the top, with no colour of their own.
      if (width < 900) await expect.poll(async () => { const c = await colours(); return c.tabs === c.paper && c.page === c.paper; }, `${theme} ${route}`).toBe(true);
      const href = await page.evaluate(() => document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!.href);
      const m = (await (await page.request.get(href)).json()) as { theme_color: string; start_url: string };
      const strip = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--strip").trim());
      // Every screen fades into this when installed, so it has to be just what Android paints.
      expect(m.theme_color, `${theme} ${route}`).toBe(strip);
      if (!route) expect(strip, theme).toBe((await colours()).paper);
      // The same app either way, or Chrome would take it for another one.
      expect(new URL(m.start_url, href).href).toBe(baseURL);
    }
  }
});

test("About counts what's in the app, and each count leads there", async ({ page }) => {
  await open(page);
  for (const [name, n, route, heading] of [
    [/^\d+ cards$/, cards.length, "guides", "Guides"],
    [/^\d+ patient cases$/, cases.length, "cases", "Patient cases"],
    [/^\d+ conditions$/, conditions.list.length, "conditions", "Conditions"],
  ] as const) {
    await page.goto("./#/about");
    const label = page.getByRole("link", { name });
    await expect(label).toContainText(String(n));
    await label.click();
    await expect(page).toHaveURL(new RegExp(`#/${route}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }
  await page.goto("./#/about");
  // The model's licences ask for this credit, so it has to stay.
  for (const [name, href] of [["Z-Anatomy", "z-anatomy.com"], ["BodyParts3D", "lifesciencedb.jp"], ["Brain for Blender", "brainder.org"], ["CC BY-SA 4.0", "by-sa/4.0"], ["CC BY 4.0", "by/4.0"], ["CC BY-SA 3.0", "by-sa/3.0"]] as const)
    await expect(page.getByRole("link", { name, exact: true }).first()).toHaveAttribute("href", new RegExp(href));
  await page.getByRole("button", { name: "Move it to another device" }).click();
  await expect(page.getByRole("heading", { name: "Move your progress" })).toBeVisible();
});

test("an old link to Practice, spelled with an s, still opens it", async ({ page }) => {
  await open(page);
  await page.goto("./#/practise");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Practice");
});

test("the end of About is clear of the tabs", async ({ page }) => {
  await open(page);
  await page.goto("./#/about");
  const last = page.locator(".credits .small > div").last();
  await expect(last).toBeVisible();
  await page.evaluate(() => document.getElementById("app")!.scrollTo(0, 1e6));
  const [end, limit] = await last.evaluate((e) => {
    const nav = document.querySelector("nav")!;
    return [e.getBoundingClientRect().bottom, getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : innerHeight];
  });
  expect(limit - end).toBeGreaterThan(40);
});
