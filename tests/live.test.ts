import { beforeEach, expect, it, vi } from "vitest";

let live: typeof import("../src/live");
let running = "";
const mover = (name: string) => {
  const go = () => {
    live.runs(go);
    running = name;
  };
  return go;
};
beforeEach(async () => {
  vi.resetModules();
  live = await import("../src/live");
  running = "";
});

it("keeps one movement going until it's mostly out of view, then lets the next take over", () => {
  const [a, b] = [mover("a"), mover("b")];
  live.arrive(a);
  live.arrive(b);
  expect(running).toBe("a");
  live.leave(a);
  expect(running).toBe("b");
  live.arrive(a);
  expect(running).toBe("b");
});

it("hands over whichever of the two is noticed first", () => {
  const [a, b] = [mover("a"), mover("b")];
  live.arrive(b);
  live.leave(b);
  expect(running).toBe("b");
  live.arrive(a);
  expect(running).toBe("a");
});
