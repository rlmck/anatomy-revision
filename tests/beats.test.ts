import { expect, it } from "vitest";
import { beatsOf, furthest } from "../src/atlas/beats";
import { MOTIONS, poseAt } from "../src/atlas/motions";
import { MOVES } from "../src/atlas/moves";

const FRAME = 1000 / 60;
const angles = (id: string, k: number) => {
  // On a hold the arm is also carried along, in millimetres.
  const { carryX: _x, carryY: _y, carryZ: _z, ...rest } = poseAt(MOTIONS[id]!, k);
  return rest;
};

it("never jumps from one frame to the next, even where a movement starts again", () => {
  for (const [id, m] of Object.entries(MOTIONS)) {
    const beats = beatsOf(m);
    let was = angles(id, beats.at(0).k);
    for (let t = FRAME; t <= beats.length + 500; t += FRAME) {
      const now = angles(id, beats.at(t).k);
      expect(furthest(was, now), `${id} at ${Math.round(t)} ms`).toBeLessThan(4);
      was = now;
    }
  }
  for (const [id, m] of Object.entries(MOVES)) expect(beatsOf({ from: {}, ...m }).length, id).toBeLessThan(6000);
});

it("stops for a moment at every shape in the tendon glides, and goes on from the last to the first", () => {
  const m = MOTIONS["tendon-glides"]!;
  const beats = beatsOf(m);
  const stops = [m.from, ...m.through!, m.to];
  const still = stops.map(() => 0);
  let back = 0;
  for (let t = 0; t < beats.length; t += FRAME) {
    const k = beats.at(t).k;
    stops.forEach((_, i) => {
      if (Math.abs(k * (stops.length - 1) - i) < 1e-9) still[i]! += FRAME;
    });
    if (t && k < beats.at(t - FRAME).k - 1e-9) back++;
  }
  for (const [i, ms] of still.entries()) if (i && stops[i] !== m.from) expect(ms, `shape ${i}`).toBeGreaterThan(500);
  // Only the last shape is left by going back, about a second and a half, and the whole round isn't played in reverse.
  expect(back * FRAME).toBeLessThan(2000);
});

it("closes the fist in one movement, with the thumb following the fingers in", () => {
  const m = MOTIONS.fist!;
  const beats = beatsOf(m);
  const start = beats.when(0);
  const end = beats.when(1);
  for (let t = start + 100; t < end - 150; t += 50) expect(furthest(angles("fist", beats.at(t).k), angles("fist", beats.at(t + 50).k)), `${Math.round(t - start)} ms`).toBeGreaterThan(0.05);
  expect(poseAt(m, 0.4).thumbFlex).toBeLessThan(2);
  expect(poseAt(m, 0.7).pip3! / m.to.pip3!).toBeGreaterThan(0.99);
});

it("carries on from wherever the slider was left", () => {
  for (const [id, m] of Object.entries(MOTIONS)) {
    const beats = beatsOf(m);
    for (let k = 0; k <= 1; k += 0.05) expect(beats.at(beats.when(k)).slider, `${id} at ${k}`).toBeCloseTo(k === 1 && m.loop ? 0 : k, 2);
  }
});
