import sharp from "sharp";
import { expect, it } from "vitest";
import { COLOURS, joints } from "../src/jointPages";
import { pictures } from "../src/Plate";

it("colours something on its picture for everything in a joint's list that's on it, and for nothing else", async () => {
  const lists = joints.flatMap((j) => j.chapters.flatMap((c) => c.blocks.flatMap((b) => ("items" in b && b.pic ? [b] : []))));
  expect(lists.length).toBeGreaterThan(60);
  expect(new Set(lists.map((b) => b.pic)).size).toBe(lists.length);
  await Promise.all(
    lists.map(async (b) => {
      const p = pictures[b.pic!]!;
      expect(p.map, `${b.pic} has no map`).toBeTruthy();
      const { data, info } = await sharp(`public/plates/${p.map}`).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
      expect(info.width / info.height, b.pic).toBeCloseTo(p.w / p.h, 2);
      const dots = new Array<number>(256).fill(0);
      for (const n of data) dots[n]!++;
      expect(b.items.length).toBeLessThanOrEqual(COLOURS.length);
      for (const [i, x] of b.items.entries()) expect(dots[i + 1]! > 150, `${b.pic}: ${x.n}`).toBe(!!x.pin);
      expect(dots.slice(b.items.length + 1).some(Boolean), b.pic).toBe(false);
    }),
  );
});
