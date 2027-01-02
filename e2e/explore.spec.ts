import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { BODY_WAIT, cards, EVENING, importOld, open, position, presser, progressFile, stored, test, inLesson, lessonOf } from "./helpers";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const topics = JSON.parse(readFileSync("content/topics.json", "utf8")).topics as { id: string; name: string }[];
const ready = (page: Page) => expect(page.locator(".stage.ready .tag").first()).toBeVisible({ timeout: BODY_WAIT });

test("from the whole body to a region to a muscle, by tapping the body itself", async ({ page, hasTouch }) => {
  await open(page);
  await page.getByRole("link", { name: "Atlas" }).click();
  await ready(page);
  const at = async (name: string) => {
    // The dot at the end of the word's line is on the part itself.
    const i = await page.locator(".tag").evaluateAll((all, n) => all.findIndex((e) => e.textContent === n), name);
    const circle = page.locator(".tags svg circle").nth(i);
    // The view glides to its place, so wait until it's there.
    let dot = (await circle.boundingBox())!;
    for (let still = 0; still < 3; ) {
      await page.waitForTimeout(80);
      const now = (await circle.boundingBox())!;
      still = now && Math.hypot(now.x - dot.x, now.y - dot.y) < 0.5 ? still + 1 : 0;
      dot = now;
    }
    const [x, y] = [dot.x + dot.width / 2, dot.y + dot.height / 2];
    await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  };
  await at("Shoulder");
  await expect(h1(page)).toHaveText("Shoulder");
  await ready(page);
  await expect(page.locator(".tag", { hasText: "Deltoid" })).toBeVisible();
  await at("Deltoid");
  await expect(h1(page)).toHaveText("Deltoid");
  for (const [row, says] of [["Origin", "acromion"], ["Insertion", "humerus"], ["Action", "Abducts"], ["Nerve", "Axillary"]] as const) {
    const button = page.locator("button.row", { hasText: row });
    await expect(button).toContainText(says);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.locator(".tag", { hasText: "Axillary nerve" })).toBeVisible();
  await page.getByRole("button", { name: "Show it on its own" }).click();
  await page.goBack();
  await expect(h1(page)).toHaveText("Shoulder");
});

test("layers peel back to the bones", async ({ page }) => {
  await page.goto("./#/atlas/shoulder");
  await ready(page);
  await expect(page.locator(".tag", { hasText: "Subscapularis" })).toHaveCount(0);
  await page.getByRole("radio", { name: "Skeleton" }).check({ force: true });
  await expect(page.locator(".tag", { hasText: "Humerus" })).toBeVisible();
  await expect(page.locator(".tag", { hasText: "Deltoid" })).toHaveCount(0);
});

test("the atlas works by keyboard", async ({ page }) => {
  await page.goto("./#/atlas/heart");
  await ready(page);
  await page.locator("button.tag").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Back to heart" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Heart");
});

test("search finds a muscle by a slip of the thumb and opens it", async ({ page }) => {
  await open(page);
  await page.keyboard.press("/");
  const box = page.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill("infraspinatis");
  await expect(page.getByRole("option").first()).toContainText("Infraspinatus");
  await page.keyboard.press("Enter");
  await expect(h1(page)).toHaveText("Infraspinatus");
  await page.getByRole("button", { name: /^Search/ }).filter({ visible: true }).first().click();
  await box.fill("zzzz");
  await expect(page.getByText("Nothing matches")).toBeVisible();
  await box.fill("blood pressure");
  await page.getByRole("option").first().click();
  await expect(page.locator(".page.guide h1")).toHaveText("Cardiac cycle and blood pressure");
});

// In parts, so they can run side by side.
for (const part of [0, 1, 2, 3])
  test(`every topic has a guide that fits, with every picture there, part ${part + 1}`, async ({ page }) => {
  await open(page);
  const missing: string[] = [];
  page.on("response", (r) => r.status() >= 400 && missing.push(r.url()));
  for (const t of topics.filter((_, i) => i % 4 === part)) {
    await page.goto(`./#/guide/${t.id}`);
    await expect(h1(page)).toHaveText(t.name);
    for (const name of ["The big picture", "The parts to know", "How they work together", "Why it matters to a physio", "Easily mixed up", "Your progress"]) await expect(page.getByRole("heading", { name, exact: true })).toBeAttached();
    // Every step has something to look at.
    const steps = page.locator(".stepper li button");
    for (let i = 0; i < (await steps.count()); i++) {
      await steps.nth(i).click();
      await expect(page.locator(".stepper .frame :is(img, svg)").first(), `${t.id} step ${i + 1}`).toBeVisible();
    }
    expect.soft(await page.evaluate(() => document.getElementById("app")!.scrollWidth - innerWidth), t.id).toBeLessThanOrEqual(0);
    await expect(page.locator(".tile")).toHaveCount(cards.filter((c) => c.topic === t.id).length);
  }
  expect(missing).toEqual([]);
});

test("a card opens over its guide, and its neighbours follow", async ({ page }) => {
  await page.goto("./#/guide/shoulder");
  await page.locator(".tile", { hasText: "Subscapularis" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { level: 2 })).toHaveText("Subscapularis");
  await page.keyboard.press("ArrowRight");
  await expect(sheet.getByRole("heading", { level: 2 })).toHaveText("Deltoid");
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(h1(page)).toHaveText("Shoulder");
});

for (const how of ["touch", "keyboard"] as const)
  test(`a round of Label it by ${how}, with nothing on screen that gives an answer away`, async ({ page, hasTouch }) => {
    test.slow(); // a dozen 3D pictures, drawn without a graphics chip
    await page.goto("./#/guide/shoulder");
    await expect(h1(page)).toHaveText("Shoulder");
    if (how === "touch") await page.getByRole("button", { name: /^Label it/ }).click();
    else await page.keyboard.press("l");
    const press = presser(page, how, !!hasTouch);
    const [, total] = await position(page);
    expect(total).toBeGreaterThan(8);
    const kinds = new Set<string>();
    for (let n = 1; n <= total; n++) {
      await expect(page.locator(".count")).toHaveText(`${n} of ${total}`);
      const tap = (await page.locator(".by-tap").count()) > 0;
      kinds.add(tap ? "tap" : "name");
      await expect(page.locator(".label-it .painted")).toBeVisible();
      const before = await page.locator(".label-it").evaluate((e) => {
        const c = e.cloneNode(true) as HTMLElement;
        c.querySelector(".opts")?.remove();
        return c.outerHTML.toLowerCase();
      });
      if (tap) {
        await press("numbers");
        await press("spot");
      } else {
        const names = await page.locator(".opts button > span").allTextContents();
        expect(names).toHaveLength(4);
        // The page around the choices says none of them, not even in a label or an address.
        for (const name of names) {
          expect(before).not.toContain(name.toLowerCase());
          expect(before).not.toContain(name.toLowerCase().replace(/ /g, "-"));
        }
        await press("option");
        // A wrong name is always put right, by name and beside it.
        await expect(page.locator(".opts .is-right")).toBeVisible();
        // The question still reads as a question.
        await expect(h1(page)).toHaveText("Name the part");
        if (await page.locator(".opts .is-wrong").count()) {
          const answer = (await page.locator(".opts .is-right > span").evaluate((e) => e.firstChild!.textContent))!;
          await expect(page.locator(".verdict h2")).toHaveText(new RegExp(`^Not quite\\. The answer is ${answer}\\.$`, "i"));
        }
      }
      await expect(page.locator(".verdict h2")).toBeVisible();
      await press("next");
    }
    expect(kinds).toEqual(new Set(["tap", "name"]));
    await expect(h1(page)).toHaveText(new RegExp(`^\\d+ of ${total} right$`));
    expect((await stored(page)).cards.length).toBeGreaterThan(5);
  });

test("tapping the named part on the picture is right, and tapping another says what it was", async ({ page, hasTouch }) => {
  test.slow(); // a dozen 3D pictures, drawn without a graphics chip
  const GROUPS: Record<string, string[]> = {
    "msk:quadriceps": ["msk:rectus-femoris", "msk:vastus-lateralis", "msk:vastus-medialis", "msk:vastus-intermedius"],
    "msk:hamstrings": ["msk:biceps-femoris", "msk:semitendinosus", "msk:semimembranosus"],
    "msk:hip-adductors": ["msk:adductor-longus", "msk:adductor-brevis", "msk:adductor-magnus", "msk:pectineus", "msk:gracilis"],
    "msk:iliopsoas": ["s:iliacus", "s:psoas-major"],
  };
  const plates = JSON.parse(readFileSync("src/plates.json", "utf8")) as Record<string, { targets?: Record<string, [number, number]> }>;
  // The same shuffle every time, so the round always has several questions answered by tapping.
  await page.addInitScript(() => {
    let n = 7;
    Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  });
  await page.goto("./#/guide/hip");
  await expect(h1(page)).toHaveText("Hip and thigh");
  await page.keyboard.press("l");
  const [, total] = await position(page);
  let right = 0;
  let wrong = 0;
  for (let n = 1; n <= total; n++) {
    await expect(page.locator(".count")).toHaveText(`${n} of ${total}`);
    if (await page.locator(".by-tap").count()) {
      const saved = () => page.evaluate(() => new Promise<{ pos: number; steps: { id: string; scene: string }[] }>((done) => {
        const req = indexedDB.open("anatomy-revision");
        req.onsuccess = () => {
          const get = req.result.transaction("kv").objectStore("kv").get("practice");
          get.onsuccess = () => (req.result.close(), done(get.result));
        };
      }));
      await expect.poll(async () => (await saved()).pos).toBe(n - 1);
      const step = (await saved()).steps[n - 1]!;
      const targets = plates[step.scene]!.targets!;
      const others = Object.keys(targets).filter((id) => id.startsWith("msk:") && id !== step.id && id !== "msk:hip-bone");
      const miss = wrong === 0 && right > 0;
      // Some cards cover several muscles, and any of them is right.
      const here = step.id in targets ? step.id : GROUPS[step.id]!.find((part) => part in targets)!;
      const other = others.find((id) => id !== here && !GROUPS[step.id]?.includes(id))!;
      const [x, y] = targets[miss ? other : here]!;
      // Until the picture has been painted there's nothing to tap.
      await expect(page.locator(".label-it .painted[data-painted]")).toBeVisible();
      const box = (await page.locator(".label-it .canvas").boundingBox())!;
      const [px, py] = [box.x + x * box.width, box.y + y * box.height];
      await (hasTouch ? page.touchscreen.tap(px, py) : page.mouse.click(px, py));
      await expect(page.locator(".verdict h2"), `${step.scene} ${step.id}, tapped ${miss ? other : here}`).toHaveText(miss ? /^(That's the|Correct)/ : "Correct");
      // What was tapped turns red and what was asked for turns green. After a right answer there's only green.
      const shades = () => page.locator(".label-it .painted").evaluate((c) => {
        const d = (c as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, (c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height).data;
        let green = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 200 && d[i + 1]! > d[i]! * 1.2) green++;
        return green;
      });
      await expect.poll(shades).toBeGreaterThan(100);
      await expect(page.locator(".missed-tap")).toHaveCount(miss && (await page.locator(".verdict .no").count()) ? 1 : 0);
      miss ? wrong++ : right++;
    } else await page.keyboard.press("1");
    await page.keyboard.press("Enter");
  }
  expect(right).toBeGreaterThan(1);
  expect(wrong).toBe(1);
});

test("the lightbulb lights up a part to be named for a moment, and isn't there for one to be tapped", async ({ page }) => {
  await page.goto("./#/guide/shoulder");
  await expect(h1(page)).toHaveText("Shoulder");
  await page.keyboard.press("l");
  const amber = () => page.locator(".label-it .painted").evaluate((c) => {
    const d = (c as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, (c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 200 && d[i]! > 120 && d[i + 1]! > d[i]! * 0.65 && d[i + 2]! < d[i]! * 0.3) n++;
    return n;
  });
  const kinds = new Set<string>();
  const [, total] = await position(page);
  for (let n = 1; n <= total && kinds.size < 2; n++) {
    await expect(page.locator(".count")).toHaveText(`${n} of ${total}`);
    const kind = (await page.locator(".by-tap").count()) ? "tap" : "name";
    const bulb = page.getByRole("button", { name: /^Hint/ });
    if (kind === "tap") {
      // Lighting it up would be the answer.
      await expect(page.locator(".label-it .painted[data-painted]")).toBeVisible();
      await expect(bulb).toHaveCount(0);
      await page.keyboard.press("h");
      await page.waitForTimeout(600);
      expect(await amber()).toBeLessThan(20);
    } else if (!kinds.has(kind)) {
      await expect(page.locator(".label-it .painted[data-painted]")).toBeVisible();
      expect(await amber()).toBeLessThan(20);
      // Watched from inside the page, because on a slow machine it can be over before the page answers a question about it.
      await page.locator(".label-it .painted").evaluate((c: HTMLCanvasElement) => {
        const seen = window as unknown as { most: number };
        seen.most = 0;
        const look = setInterval(() => {
          if (!c.isConnected) return clearInterval(look);
          const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 200 && d[i]! > 120 && d[i + 1]! > d[i]! * 0.65 && d[i + 2]! < d[i]! * 0.3) n++;
          seen.most = Math.max(seen.most, n);
        }, 100);
      });
      await bulb.click();
      await expect.poll(() => page.evaluate(() => (window as unknown as { most: number }).most)).toBeGreaterThan(50);
      await expect(page.locator(".bulb.lit")).toHaveCount(0);
      await expect.poll(amber).toBeLessThan(20);
      await expect(page.locator(".verdict h2")).toHaveCount(0);
    }
    kinds.add(kind);
    if (kind === "tap") await page.keyboard.press("n");
    await page.keyboard.press("1");
    await expect(page.locator(".verdict h2")).toBeVisible();
    await expect(bulb).toHaveCount(0);
    await page.keyboard.press("Enter");
  }
  expect(kinds).toEqual(new Set(["tap", "name"]));
});

test("Label it joins the daily session once some of its parts have been met", async ({ page }) => {
  await open(page);
  const met = cards.filter((c) => c.topic === "shoulder").slice(0, 8);
  await importOld(page, progressFile(met, EVENING - 86_400_000));
  await page.getByRole("link", { name: "Today" }).click();
  await page.keyboard.press("Enter");
  expect((await inLesson(page)).label).toBe(3);
  await page.keyboard.press("Escape");
  await lessonOf(page, "Flashcards");
  await page.keyboard.press("Enter");
  expect((await inLesson(page)).label).toBeUndefined();
});

test("every label in the atlas shows the dot it points with", async ({ page }) => {
  for (const place of ["shoulder", "hand"]) {
    await page.goto(`./#/atlas/${place}`);
    await ready(page);
    const hidden = await page.evaluate(() => {
      const box = document.querySelector(".tags svg")!.getBoundingClientRect();
      const labels = [...document.querySelectorAll(".tag")].map((e) => ({ name: e.textContent, r: e.getBoundingClientRect() }));
      return [...document.querySelectorAll(".tags circle")].flatMap((c, i) => {
        const [x, y] = [box.x + Number(c.getAttribute("cx")), box.y + Number(c.getAttribute("cy"))];
        return labels.filter(({ r }) => x > r.left && x < r.right && y > r.top && y < r.bottom).map((l) => `${labels[i]?.name} under ${l.name}`);
      });
    });
    expect(hidden, place).toEqual([]);
  }
});

const kinds = Object.fromEntries((JSON.parse(readFileSync("src/atlas/structures.json", "utf8")).structures as { name: string; kind: string }[]).map((s) => [s.name.replace(/ \(.*\)$/, ""), s.kind]));
for (const [button, place, allowed] of [["Nerves", "foot", ["nerve"]], ["Nerves", "head", ["nerve"]], ["Blood vessels", "hand", ["artery", "vein"]], ["Muscles", "shoulder", ["muscle", "tendon"]], ["Bones", "hand", ["bone"]]] as const)
  test(`with ${button.toLowerCase()} on, only those are named: ${place}`, async ({ page }) => {
    await page.goto(`./#/atlas/${place}`);
    await ready(page);
    await page.getByRole("button", { name: button, exact: true }).click();
    const named = async () => (await page.locator(".tag").allTextContents()).map((n) => kinds[n] ?? n);
    // The labels go while the nerves load, so a picture with none doesn't count.
    await expect.poll(async () => {
      const all = await named();
      return all.length > 4 ? all.filter((k) => !(allowed as readonly string[]).includes(k)) : ["too few"];
    }, { timeout: BODY_WAIT }).toEqual([]);
    await page.screenshot({ path: `test-results/screens/atlas-${place}-${button.split(" ").at(-1)!.toLowerCase()}-${test.info().project.name}.png` });
  });

test("joints: the main ones first, the small ones when asked for, and each says which bones meet", async ({ page }) => {
  await page.goto("./#/atlas/hand");
  await ready(page);
  await page.getByRole("button", { name: "Joints", exact: true }).click();
  const tag = (name: string) => page.locator(".tag", { hasText: name });
  await expect(tag("Wrist joint")).toBeVisible();
  await expect(tag("Midcarpal joint")).toHaveCount(0);
  await expect(tag("Radius")).toHaveCount(0);
  await page.screenshot({ path: `test-results/screens/atlas-hand-joints-${test.info().project.name}.png` });
  await page.getByRole("radio", { name: "Small ones too" }).check({ force: true });
  await expect(tag("Midcarpal joint")).toBeVisible();
  // Muscles can be picked out along with them.
  await page.getByRole("button", { name: "Muscles", exact: true }).click();
  await expect(tag("Flexor carpi radialis")).toBeVisible();
  await page.getByRole("button", { name: "Muscles", exact: true }).click();
  await expect(tag("Flexor carpi radialis")).toHaveCount(0);
  await tag("Wrist joint").click();
  await expect(h1(page)).toHaveText("Wrist joint");
  await expect(page.locator(".panel .what")).toContainText("between the radius and");
  await page.locator(".panel .off").getByRole("button", { name: "Radius" }).click();
  await expect(h1(page)).toHaveText("Radius");
  await expect(page.locator(".panel .off").getByRole("button", { name: "Elbow joint" })).toBeVisible();
});

test("the skull comes apart into its bones, with the cartilage of the nose taken off when bones are picked out", async ({ page }) => {
  await page.goto("./#/atlas/head");
  await ready(page);
  await page.getByRole("radio", { name: "Skeleton" }).check({ force: true });
  const tag = (name: string) => page.locator(".tag", { hasText: name });
  await expect(tag("Frontal bone")).toBeVisible();
  await expect(tag("Mandible")).toBeVisible();
  await page.screenshot({ path: `test-results/screens/atlas-head-skeleton-${test.info().project.name}.png` });
  await tag("Frontal bone").click();
  await expect(page.locator(".panel .what")).toHaveText(cards.find((c) => c.id === "msk:frontal-bone")!.definition);
  await page.locator(".panel .off").getByRole("button", { name: "Sphenoid bone" }).click();
  await expect(h1(page)).toHaveText("Sphenoid bone");
  await expect(tag("Greater wings")).toBeVisible();
  await page.screenshot({ path: `test-results/screens/atlas-sphenoid-${test.info().project.name}.png` });
});

test("a bone names its own parts, and picks one out when it's pressed", async ({ page }) => {
  await page.goto("./#/atlas/chest/msk:sternum");
  await ready(page);
  const tag = (name: string) => page.locator(".tag", { hasText: name });
  for (const part of ["Manubrium", "Body", "Xiphoid process"]) await expect(tag(part)).toBeVisible();
  await page.screenshot({ path: `test-results/screens/atlas-sternum-${test.info().project.name}.png` });
  const chip = page.locator(".makeup").getByRole("button", { name: "Manubrium" });
  await tag("Manubrium").click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(tag("Xiphoid process")).toHaveCount(0);
  await expect(tag("Manubrium")).toBeVisible();
  // Back lets go of it first, and stays on the bone.
  await page.getByRole("button", { name: /^Back to/ }).click();
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await expect(tag("Xiphoid process")).toBeVisible();
  await expect(h1(page)).toHaveText("Sternum");
});

test("one vertebra opens into its own parts, and a part with a page of its own goes there", async ({ page }) => {
  await page.goto("./#/atlas/back/msk:lumbar-vertebrae");
  await ready(page);
  const list = page.locator(".makeup");
  const tag = (name: string) => page.locator(".tag", { hasText: name });
  await expect(tag("L3")).toBeVisible();
  await list.getByRole("button", { name: "L3" }).click();
  await expect(page.getByRole("heading", { name: "Parts of L3" })).toBeVisible();
  await expect(tag("Spinous process")).toBeVisible();
  await expect(tag("L4")).toHaveCount(0);
  await page.screenshot({ path: `test-results/screens/atlas-vertebra-${test.info().project.name}.png` });
  await list.getByRole("button", { name: "All of them" }).click();
  await expect(tag("L4")).toBeVisible();
  await page.goto("./#/atlas/shoulder/msk:scapula");
  await list.getByRole("button", { name: "Acromion" }).click();
  await expect(h1(page)).toHaveText("Acromion");
});

for (const [place, name, everyday] of [["knee", "Tibiofemoral joint", "knee joint"], ["hip", "Acetabulofemoral joint", "hip joint"]] as const)
  test(`the ${everyday} goes by its anatomical name, and is found by its everyday one`, async ({ page }) => {
    await page.goto(`./#/atlas/${place}`);
    await ready(page);
    await page.getByRole("button", { name: "Joints", exact: true }).click();
    await expect(page.locator(".tag", { hasText: name })).toBeVisible({ timeout: BODY_WAIT });
    await page.screenshot({ path: `test-results/screens/atlas-${place}-joints-${test.info().project.name}.png` });
    await page.keyboard.press("/");
    await page.getByRole("combobox").fill(everyday);
    await expect(page.getByRole("option").first()).toContainText(name);
  });

test("a vessel on the back of the hand is turned to face you", async ({ page }) => {
  await page.goto("./#/atlas/hand");
  await ready(page);
  await page.getByRole("button", { name: "Blood vessels", exact: true }).click();
  // From the front, the thumb side of the right arm is on the left. From the back it's on the right.
  await expect(page.locator(".tag.left", { hasText: "Cephalic vein" })).toBeVisible({ timeout: BODY_WAIT });
  await page.goto("./#/atlas/hand/s:dorsal-metacarpal-arteries");
  await expect(page.locator(".tag.still", { hasText: "Dorsal metacarpal arteries" })).toBeVisible();
  await expect(page.locator(".tag.right", { hasText: "Cephalic vein" })).toBeVisible();
});

test("a part to be named sits in the middle, and can be turned round and put back", async ({ page }) => {
  await page.addInitScript(() => {
    let n = 7;
    Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  });
  await page.goto("./#/guide/shoulder");
  await expect(h1(page)).toHaveText("Shoulder");
  await page.keyboard.press("l");
  while (await page.locator(".by-tap").count()) {
    const now = await page.locator(".count").textContent();
    await page.keyboard.press("n");
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    await expect(page.locator(".count")).not.toHaveText(now!);
  }
  await expect(page.locator(".canvas.solid")).toBeVisible({ timeout: BODY_WAIT });
  const box = (await page.locator(".label-it .canvas").boundingBox())!;
  const off = async () => {
    const r = (await page.locator(".body3d .pointer .ring").boundingBox())!;
    return Math.hypot(r.x + r.width / 2 - box.x - box.width / 2, r.y + r.height / 2 - box.y - box.height / 2) / box.width;
  };
  await expect.poll(off).toBeLessThan(0.03);
  const back = page.getByRole("button", { name: "Put it back" });
  await expect(back).toHaveCount(0);
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 3];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 10, { steps: 6 });
  await page.mouse.up();
  // Turning isn't answering, and the part stays in the middle.
  await expect(back).toBeVisible();
  // The line above it no longer says it's seen from where it was.
  await expect(page.locator(".ask-label .view")).toHaveText(/^Now from/);
  await expect(page.locator(".verdict h2")).toHaveCount(0);
  expect(await off()).toBeLessThan(0.05);
  await page.screenshot({ path: `test-results/screens/label-turned-${test.info().project.name}.png` });
  await back.click();
  await expect(back).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(back).toBeVisible();
  await page.keyboard.press("1");
  await expect(page.locator(".verdict h2")).toBeVisible();
});

test("a tap near a nerve picks it, says where it comes from, and keeps the others in view", async ({ page, hasTouch }) => {
  await page.goto("./#/atlas/shoulder");
  await ready(page);
  await page.getByRole("button", { name: "Nerves", exact: true }).click();
  const tag = page.locator(".tag", { hasText: /^Radial nerve$/ });
  await expect(tag).toBeVisible({ timeout: BODY_WAIT });
  const dot = async (name: RegExp) => {
    const i = await page.locator(".tag").evaluateAll((all, n) => all.findIndex((e) => new RegExp(n).test(e.textContent!)), name.source);
    const box = (await page.locator(".tags svg circle").nth(i).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const [x, y] = await dot(/^Radial nerve$/);
  await (hasTouch ? page.touchscreen.tap(x + 3, y) : page.mouse.click(x + 3, y));
  await expect(page.locator(".panel .from, .panel .off").first()).toBeVisible();
  await expect(page).toHaveURL(/atlas\/shoulder\//);
  await expect(page.locator(".tag.still")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(h1(page)).toHaveText("Shoulder");
  await expect(page.getByRole("button", { name: "Nerves", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("a nerve lists its branches, and each one opens", async ({ page }) => {
  await page.goto("./#/atlas/nerves/neuro:radial-nerve");
  await ready(page);
  await expect(page.locator(".panel .from")).toContainText("Branch of the posterior cord");
  await page.locator(".panel .off").getByRole("button", { name: "Deep branch of the radial nerve" }).click();
  await expect(h1(page)).toHaveText("Deep branch of the radial nerve");
  await expect(page.locator(".panel .from").first()).toContainText("Branch of the radial nerve");
  await page.locator(".panel .from button", { hasText: "posterior interosseous nerve" }).click();
  await expect(h1(page)).toHaveText("Posterior interosseous nerve");
});
