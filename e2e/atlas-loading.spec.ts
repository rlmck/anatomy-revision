import { expect, type Page } from "@playwright/test";
import sharp from "sharp";
import { BODY_WAIT, test } from "./helpers";

const tag = (page: Page, name: string | RegExp) => page.locator(".tag", { hasText: name });
const ready = (page: Page) => expect(page.locator(".stage.ready .tag").first()).toBeVisible({ timeout: BODY_WAIT });
/** What a phone does to an app left in the background: it takes the graphics memory back. */
const loseGraphics = (page: Page) => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.gl")!.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
/** Marks the view that's showing, so a new one can be told from it. */
const isNew = (page: Page) => expect(page.locator("canvas.gl:not([data-old])")).toHaveCount(1, { timeout: BODY_WAIT });
const markOld = (page: Page) => page.locator("canvas.gl").evaluate((c) => void ((c as HTMLElement).dataset.old = "1"));

test("the carpal tunnel has the median nerve in it", async ({ page }) => {
  await page.goto("./#/atlas/hand/msk:carpal-tunnel");
  await expect(tag(page, "Carpal tunnel")).toBeVisible({ timeout: BODY_WAIT });
  /** How many dots of the picture are the yellow of a nerve. */
  const yellow = async () => {
    const box = (await page.locator(".stage").boundingBox())!;
    const shot = await page.screenshot({ clip: { ...box, y: box.y + 80, height: box.height * 0.35, width: box.width * 0.6 } });
    const { data, info } = await sharp(shot).raw().toBuffer({ resolveWithObject: true });
    let n = 0;
    for (let i = 0; i < data.length; i += info.channels) if (data[i]! > 170 && data[i]! - data[i + 2]! > 100 && data[i + 1]! > 110) n++;
    return n;
  };
  await expect.poll(yellow, { timeout: BODY_WAIT }).toBeGreaterThan(500);
});

test("a branch of the aorta opens among the vessels, drawn and named", async ({ page }) => {
  await page.goto("./#/atlas/heart/cardio:aorta");
  await ready(page);
  await page.locator(".panel .off").getByRole("button", { name: "Coeliac trunk" }).click();
  await expect(page).toHaveURL(/atlas\/vessels\/s:coeliac-trunk/);
  // It's only named if it can be seen.
  await expect(tag(page, "Coeliac trunk")).toBeVisible({ timeout: BODY_WAIT });
});

test("a muscle only offers the ends that are marked on the body", async ({ page }) => {
  await page.goto("./#/atlas/back/msk:multifidus");
  await ready(page);
  await expect(page.locator(".row", { hasText: "Origin" })).toBeVisible();
  await expect(page.locator("button.row")).toHaveCount(0);
  await page.goto("./#/atlas/shoulder/msk:deltoid");
  await expect(page.locator("button.row", { hasText: "Origin" })).toBeVisible();
});

test("a muscle that starts in two places has both coloured and named, and says what isn't coloured", async ({ page }) => {
  await page.goto("./#/atlas/hand/msk:biceps-brachii");
  await ready(page);
  await page.locator("button.row", { hasText: "Origin" }).click();
  await expect(page.locator(".tag.pin-1")).toHaveCount(2, { timeout: BODY_WAIT });
  await expect(page.locator(".tag.pin-1", { hasText: "short" })).toBeVisible();
  await expect(page.locator(".tag.pin-1", { hasText: "long" })).toBeVisible();
  await expect(page.locator(".unmarked")).toHaveText("Not coloured on the body: the bicipital aponeurosis.");
});

test("the atlas picks up where it was when the phone takes the graphics back", async ({ page }) => {
  await page.goto("./#/atlas/shoulder/msk:deltoid");
  await ready(page);
  await page.locator("button.row", { hasText: "Origin" }).click();
  await expect(page.locator(".tag.pin-1")).toBeVisible();
  await markOld(page);
  await loseGraphics(page);
  await isNew(page);
  for (const pin of ["pin-1", "pin-2"]) await expect(page.locator(`.stage.ready .tag.${pin}`)).toBeVisible({ timeout: BODY_WAIT });
  await expect(page.locator("canvas.gl")).toHaveCount(1);
  await page.locator("button.row", { hasText: "Action" }).click();
  await expect(page.locator(".ride")).toHaveCount(2);
  await markOld(page);
  await loseGraphics(page);
  await isNew(page);
  await expect(page.locator(".stage.ready .ride")).toHaveCount(2, { timeout: BODY_WAIT });
});

test.describe(() => {
  // The service worker would fetch them out of the test's sight.
  test.use({ expected: /ERR_FAILED/, serviceWorkers: "block" });
  test("if only the nerves won't load, the body stays and they can be asked for again", async ({ page }) => {
    let signal = false;
    await page.route(/\/nerves-\w+\.bin/, (r) => (signal ? r.continue() : r.abort()));
    await page.goto("./#/atlas/shoulder");
    await ready(page);
    await page.getByRole("button", { name: "Nerves", exact: true }).click();
    const says = page.getByRole("alert");
    await expect(says).toContainText("The nerves couldn't be loaded");
    await expect(page.locator(".stage.ready")).toBeVisible();
    await page.screenshot({ path: `test-results/screens/atlas-no-nerves-${test.info().project.name}.png` });
    await page.evaluate(() => void (document.body.dataset.same = "1"));
    signal = true;
    await says.getByRole("button", { name: "Try again" }).click();
    await expect(says).toHaveCount(0);
    await expect(tag(page, /^Suprascapular nerve$/)).toBeVisible({ timeout: BODY_WAIT });
    expect(await page.evaluate(() => document.body.dataset.same)).toBe("1");
  });
});

/** The first movement in the shoulder's guide. */
async function mover(page: Page) {
  await page.goto("./#/guide/shoulder");
  const steps = page.locator(".stepper li button");
  await expect(steps.first()).toBeVisible();
  for (let i = 0; i < (await steps.count()) && !(await page.locator(".mover").count()); i++) await steps.nth(i).click();
  await page.locator(".mover").scrollIntoViewIfNeeded();
  return page.locator(".mover");
}

test("a movement goes back to its picture when the phone takes the graphics back", async ({ page }) => {
  const it = await mover(page);
  await it.getByRole("button", { name: "See it move" }).click();
  await expect(it.locator("canvas.gl")).toBeVisible({ timeout: BODY_WAIT });
  await expect(it).toHaveClass(/live/, { timeout: BODY_WAIT });
  await loseGraphics(page);
  await expect(it.getByRole("button", { name: "See it move" })).toBeVisible();
  await expect(it.locator("canvas.gl")).toHaveCount(0);
  await it.getByRole("button", { name: "See it move" }).click();
  await expect(it).toHaveClass(/live/, { timeout: BODY_WAIT });
});

test.describe(() => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });
  test("a movement scrolled past while the 3D is being fetched doesn't start out of sight", async ({ page }) => {
    // Movements run by themselves once the atlas has been opened.
    await page.addInitScript(() => localStorage.setItem("atlas", "1"));
    const held: (() => void)[] = [];
    let hold = true;
    await page.route(/assets\/stage-.*\.js/, async (r) => {
      if (hold) await new Promise<void>((go) => held.push(go));
      await r.continue();
    });
    const it = await mover(page);
    await expect(it.getByRole("button", { name: "Getting it ready" })).toBeVisible();
    await expect.poll(() => held.length).toBeGreaterThan(0);
    await page.evaluate(() => document.getElementById("app")!.scrollTo({ top: 1e6, behavior: "instant" }));
    await expect(it.getByRole("button", { name: "See it move" })).toBeAttached();
    hold = false;
    held.forEach((go) => go());
    await page.waitForTimeout(1500);
    await expect(page.locator("canvas.gl")).toHaveCount(0);
    await it.scrollIntoViewIfNeeded();
    await expect(it).toHaveClass(/live/, { timeout: BODY_WAIT });
  });
  test("with several movements on a page, one runs at a time and the next carries on when it's scrolled away", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("atlas", "1"));
    await page.setViewportSize({ width: 412, height: 915 });
    await page.goto("./#/diagnose/plate");
    await page.locator(".tabs button", { hasText: "Get better" }).click();
    const [first, second] = [page.locator(".mover").nth(0), page.locator(".mover").nth(1)];
    const scrollTo = (it: typeof first, top: number) => it.locator(".seen").evaluate((e, y) => document.getElementById("app")!.scrollBy({ top: e.getBoundingClientRect().top - y, behavior: "instant" }), top);
    await scrollTo(first, 60);
    await expect(first).toHaveClass(/live/, { timeout: BODY_WAIT });
    await expect(second).not.toHaveClass(/live/);
    await scrollTo(second, 400);
    await expect(second).toHaveClass(/live/, { timeout: BODY_WAIT });
    // The first keeps a picture of where it had got to, so it doesn't jump, and goes on from there.
    await scrollTo(first, 200);
    await expect(first).toHaveClass(/live/, { timeout: BODY_WAIT });
    await expect(page.locator("canvas.gl")).toHaveCount(1);
  });
  test("a movement paused stays where it is, and goes on from there", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("atlas", "1"));
    const it = await mover(page);
    await expect(it).toHaveClass(/live/, { timeout: BODY_WAIT });
    const slider = it.getByRole("slider");
    const at = async () => Number(await slider.inputValue());
    await expect.poll(at).toBeLessThan(60);
    await it.getByRole("button", { name: "Pause" }).click();
    const paused = await at();
    await page.waitForTimeout(600);
    expect(await at()).toBe(paused);
    await it.getByRole("button", { name: "Play" }).click();
    await expect.poll(at).not.toBe(paused);
  });
  test("a movement at the bottom of a page doesn't start and stop over and over", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("atlas", "1"));
    await page.setViewportSize({ width: 412, height: 1160 });
    await page.goto("./#/joint/joint:knee/7");
    const it = page.locator(".mover");
    await expect(it).toHaveClass(/live/, { timeout: BODY_WAIT });
    // Whether it's cut off by the top of the screen, and by how much, depends on how tall the phone is, so try many.
    const changes = await it.evaluate(async (m) => {
      const app = document.getElementById("app")!;
      const heights = new Set<number>();
      let most = 0;
      for (let h = 0; h <= 260; h += 20) {
        app.style.height = `${1160 - h}px`;
        let n = 0;
        let was = m.className;
        const watch = new MutationObserver(() => {
          if (m.className !== was) n++;
          was = m.className;
        });
        watch.observe(m, { attributes: true });
        app.scrollTop = 1e6;
        await new Promise((r) => setTimeout(r, 700));
        watch.disconnect();
        heights.add(app.scrollHeight);
        most = Math.max(most, n);
      }
      return { most, heights: heights.size };
    });
    expect(changes.most).toBeLessThan(2);
    expect(changes.heights).toBe(1);
  });
});
