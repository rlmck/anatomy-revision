import { describe, expect, it } from "vitest";
import hand from "../src/atlas/hand.json";
import { pointOf, type Spot, spotAt } from "../src/atlas/spot";
import { type Answers, causes, focusOf, PLACES, questionsFor, rank } from "../src/pain";

const spot = (digit: number, part: string, face: Spot["face"]): Spot => ({ digit, part, face });
const first = (s: Spot, a: Answers) => rank(s, a).likely[0]!.cause.id;
const near = (s: Spot, a: Answers) => rank(s, a).likely.map((m) => m.cause.id);

describe("what it might be", () => {
  // Each is how the sources describe that injury, so it should come first.
  const TYPICAL: [string, Spot, Answers][] = [
    ["pulley", spot(4, "prox", "palm"), { start: ["pull"], when: ["resist", "press"], angle: ["half"], grip: ["crimp"], signs: ["pop"] }],
    ["sheath", spot(4, "prox", "palm"), { start: ["slow"], when: ["resist", "press"], angle: ["any"], grip: ["crimp"], signs: ["stiff"] }],
    ["lumbrical", spot(4, "palm-mid", "palm"), { start: ["pull"], when: ["resist"], grip: ["pocket"] }],
    ["trigger", spot(4, "mcp", "palm"), { start: ["slow"], when: ["bend"], signs: ["stuck"] }],
    ["jersey", spot(4, "dip", "palm"), { start: ["pull"], when: ["resist"], signs: ["notip"] }],
    ["mallet", spot(3, "dip", "back"), { start: ["fall"], signs: ["droop"] }],
    ["slip", spot(3, "pip", "back"), { start: ["fall"], when: ["push"], signs: ["nomid"] }],
    ["capsule", spot(3, "pip", "back"), { start: ["slow"], when: ["bend"], angle: ["full"], grip: ["crimp"], signs: ["stiff", "swell"] }],
    ["growth", spot(3, "pip", "back"), { start: ["slow"], when: ["bend"], angle: ["full"], grip: ["crimp"], signs: ["young"] }],
    ["plate", spot(3, "pip", "palm"), { start: ["fall"], when: ["straighten"], angle: ["straight"], signs: ["swell"] }],
    ["collateral", spot(2, "pip", "side"), { start: ["fall"], when: ["side"], signs: ["loose"] }],
    ["ucl", spot(1, "t-mcp", "side"), { start: ["fall"], when: ["pinch", "side"], signs: ["weak"] }],
    ["thumb-oa", spot(1, "t-base", "side"), { start: ["slow"], when: ["pinch", "twist"], signs: ["stiff"] }],
    ["dequervain", spot(0, "wrist-thumb", "side"), { start: ["slow"], when: ["thumb", "grip"] }],
    ["scaphoid", spot(0, "wrist-thumb", "back"), { start: ["fall"], when: ["weight"] }],
    ["tfcc", spot(0, "wrist-little", "side"), { start: ["fall"], when: ["twist", "weight"], signs: ["click"] }],
    ["scapholunate", spot(0, "wrist-mid", "back"), { start: ["fall"], when: ["weight", "bendb"], angle: ["back"], signs: ["click"] }],
    ["carpal", spot(0, "wrist-mid", "palm"), { start: ["slow"], signs: ["numb-m", "night"] }],
    ["hamate", spot(5, "palm-little", "palm"), { start: ["slow"], when: ["grip", "press"], grip: ["open"] }],
    ["intersection", spot(0, "forearm", "back"), { start: ["slow"], when: ["bendb"], signs: ["creak"] }],
    ["metacarpal", spot(5, "hand", "back"), { start: ["fall"], when: ["press"], signs: ["swell", "bruise"] }],
  ];
  it.each(TYPICAL)("puts %s first for its typical story", (id, s, a) => expect(first(s, a)).toBe(id));

  it("never leaves out a possible break after a fall that hurts by the snuffbox", () => {
    for (const face of ["back", "side", "palm"] as const) for (const when of [[], ["weight"], ["twist"], ["thumb"]]) expect(near(spot(0, "wrist-thumb", face), { start: ["fall"], when }), face + when).toContain("scaphoid");
  });
  it("thinks of the growth plate before anything milder in a teenager", () => {
    const got = near(spot(4, "pip", "back"), { start: ["slow"], signs: ["young", "swell"] });
    expect(got[0]).toBe("growth");
    expect(got).not.toContain("capsule");
  });
  it("mentions infection whenever a finger is hot and swollen", () => expect(near(spot(3, "prox", "palm"), { red: ["hot"], start: ["slow"], signs: ["whole"] })[0]).toBe("infection"));
  it("always has something to say, wherever is tapped and whatever is answered", () => {
    for (const { spots } of PLACES)
      for (const s of spots) {
        expect(rank(s, {}).likely.length, JSON.stringify(s)).toBeGreaterThan(0);
        for (const q of questionsFor(s)) for (const o of q.options) expect(rank(s, { [q.id]: [o.id] }).likely.length).toBeGreaterThan(0);
      }
  });
  it("can come to every cause", () => {
    for (const c of causes) expect(PLACES.some((g) => g.spots.some((s) => rank(s, { start: c.fits.start?.slice(0, 1), when: c.fits.when, angle: c.fits.angle?.slice(0, 1), grip: c.fits.grip?.slice(0, 1), signs: c.fits.signs }).likely.some((m) => m.cause.id === c.id))), c.id).toBe(true);
  });
  it("shows every cause somewhere that can be tapped", () => {
    for (const c of causes) expect(PLACES.some((g) => g.spots.some((s) => s.part === focusOf(c, null).part)), c.id).toBe(true);
  });
});

describe("questions", () => {
  it("only offers answers that could change something here", () => {
    const palm = questionsFor(spot(4, "prox", "palm")).flatMap((q) => q.options.map((o) => o.id));
    expect(palm).toContain("crimp");
    expect(palm).not.toContain("droop");
    const wrist = questionsFor(spot(0, "wrist-mid", "back"));
    expect(wrist.some((q) => q.id === "grip")).toBe(false);
  });
});

describe("a tap on the hand", () => {
  it("lands in the place it was aimed at, for every place that can be chosen in words", () => {
    for (const { spots } of PLACES)
      for (const s of spots) {
        const got = spotAt(pointOf(s) as [number, number, number]);
        expect.soft([got.part, got.face], JSON.stringify(s)).toEqual([s.part, s.face]);
      }
  });
  it("knows every finger", () => expect((hand.fingers as unknown[]).length).toBe(5));
});
