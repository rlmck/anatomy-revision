import { describe, expect, it } from "vitest";
import hand from "../src/atlas/hand.json";
import { pointOf, type Spot, spotAt } from "../src/atlas/spot";
import { type Answers, causes, flagsOf, focusOf, goFor, levelOf, PLACES, questionsFor, rank, urgent } from "../src/pain";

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
  it("says so when nothing fits, and otherwise always has something to say", () => {
    for (const { spots } of PLACES)
      for (const s of spots) {
        for (const q of questionsFor(s))
          for (const o of q.options) {
            const got = rank(s, { [q.id]: [o.id] });
            for (const m of got.likely) expect(m.score).toBeGreaterThanOrEqual(4);
          }
        // A fall that leaves it sore and swollen always has a name.
        expect(near(s, { start: ["fall"], when: ["press"], signs: ["swell"] }).length, JSON.stringify(s)).toBeGreaterThan(0);
      }
  });
  it("can come to every cause", () => {
    for (const c of causes) expect(PLACES.some((g) => g.spots.some((s) => rank(s, { start: c.fits.start?.slice(0, 1), when: c.fits.when, angle: c.fits.angle?.slice(0, 1), grip: c.fits.grip?.slice(0, 1), signs: c.fits.signs }).likely.some((m) => m.cause.id === c.id))), c.id).toBe(true);
  });
  it("shows every cause somewhere that can be tapped", () => {
    for (const c of causes) expect(PLACES.some((g) => g.spots.some((s) => s.part === focusOf(c, null).part)), c.id).toBe(true);
  });
});

// Stories where being told to wait would do harm. A clinical reader found the first version getting many of these wrong.
describe("what can't wait", () => {
  const level = (s: Spot, a: Answers) => levelOf(rank(s, a).likely[0]!.cause, a);
  const wrist = (side: "thumb" | "mid" | "little", face: Spot["face"]) => spot(0, `wrist-${side}`, face);
  const FIRST: [string, string, Spot, Answers][] = [
    ["a swollen finger with no fever", "infection", spot(3, "prox", "palm"), { red: [], start: ["slow"], when: ["stretch", "straighten", "press", "rest"], signs: ["whole"] }],
    ["the same in a climber", "infection", spot(3, "prox", "palm"), { red: [], start: ["slow"], when: ["stretch", "press"], angle: ["any"], grip: ["crimp"], signs: ["whole", "stiff", "swell"] }],
    ["a hot joint", "hot-joint", spot(3, "pip", "back"), { red: ["hot"], start: ["slow"], when: ["rest", "bend"], signs: ["swell"] }],
    ["a hot wrist", "hot-joint", wrist("mid", "back"), { red: ["hot"], start: ["slow"], when: ["rest"], signs: ["swell"] }],
    ["a hot palm", "skin-infection", spot(4, "palm-mid", "palm"), { red: ["hot"], start: ["slow"], when: ["press"], signs: ["swell"] }],
    ["a throbbing fingertip", "felon", spot(2, "tip", "palm"), { red: ["hot"], start: ["slow"], when: ["press", "rest"], signs: ["swell"] }],
    ["glass in a finger", "cut", spot(4, "prox", "palm"), { red: ["cut"], start: ["fall"], signs: ["notip"] }],
    ["a tooth over a knuckle", "cut", spot(4, "mcp", "back"), { red: ["cut"], start: ["fall"], when: ["straighten"], signs: ["swell"] }],
    ["a cut thumb that won't bend", "cut", spot(1, "t-prox", "palm"), { red: ["cut"], start: ["fall"], signs: ["notip"] }],
    ["a crushed hand", "pressure", spot(3, "palm-mid", "palm"), { red: ["severe"], start: ["fall"], when: ["rest", "stretch"], signs: ["swell"] }],
    ["a finger that stays white", "artery", spot(4, "tip", "palm"), { red: ["cold"], start: ["slow"], when: ["rest"], signs: [] }],
    ["a tendon torn at the middle joint", "jersey", spot(4, "pip", "palm"), { red: [], start: ["fall"], when: ["bend"], signs: ["notip"] }],
    ["a tendon torn on a pocket", "jersey", spot(4, "palm-mid", "palm"), { red: [], start: ["pull"], when: ["resist"], grip: ["pocket"], signs: ["pop", "notip"] }],
    ["a thumb hurt at its base", "thumb-base", spot(1, "t-base", "side"), { red: [], start: ["fall"], when: ["pinch", "press"], signs: ["swell", "bruise"] }],
    ["a young gymnast's wrist", "wrist-growth", wrist("mid", "back"), { red: [], start: ["slow"], when: ["weight", "bendb"], signs: ["young"] }],
  ];
  it.each(FIRST)("%s comes to %s", (_, id, s, a) => {
    expect(first(s, a)).toBe(id);
    expect(level(s, a)).toMatch(/now|days/);
    // It has to be said on screen as well: by the banner, or by the cause itself.
    if (!flagsOf(a).length) expect(goFor(rank(s, a).likely[0]!.cause, a)).toBeDefined();
  });
  it("flags answers that are worrying side by side", () => {
    expect(flagsOf({ red: [], start: ["slow"], when: ["stretch"], signs: ["whole"] })).toEqual(["sheath"]);
    expect(flagsOf({ start: ["fall"], signs: ["numb-m", "swell"] })).toEqual(["nerve"]);
    expect(flagsOf({ start: ["fall"], when: ["rest", "stretch"], signs: ["whole"] })).toEqual(["sheath"]);
    expect(flagsOf({ start: ["pull"], signs: ["notip"] })).toEqual(["tendon"]);
    expect(flagsOf({ red: ["hot"], start: ["fall"] })).toEqual(["hot"]);
    expect(flagsOf({ start: ["slow"], when: ["rest", "press"], signs: ["whole"] })).toEqual(["sheath"]);
    expect(flagsOf({ start: ["slow"], signs: ["neck", "weak"] })).toEqual(["neck"]);
    expect(flagsOf({ start: ["fall"], signs: ["neck", "numb-u"] })).toEqual(["neck"]);
    expect(flagsOf({ start: ["slow"], when: ["press"], signs: ["numb-m", "night"] })).toEqual([]);
    for (const id of ["odd", "cold", "hot", "cut", "severe", "sheath", "nerve", "tendon", "neck"]) expect(urgent[id]?.level, id).toBe("now");
  });
  it("doesn't cry wolf over an ordinary ache", () => {
    for (const a of [
      { start: ["pull"], when: ["resist", "press"], grip: ["crimp"], signs: ["pop", "swell"] },
      { start: ["slow"], when: ["resist", "press"], grip: ["crimp"], signs: ["stiff"] },
      { start: ["fall"], when: ["rest", "bend"], signs: ["whole", "bruise"] },
      { start: ["slow"], signs: ["whole", "both", "stiff"] },
      { start: ["slow"], signs: ["neck"] },
      { start: ["slow"], when: ["press"], grip: ["crimp"], signs: ["whole"] },
      { start: ["fall"], when: ["bend", "stretch"], signs: ["whole"] },
      { start: ["pull"], when: ["resist"], signs: ["numb-u"] },
      { start: ["slow"], signs: ["neck", "numb-m", "night"] },
      { start: ["fall"], when: ["press"], signs: ["young", "swell"] },
    ])
      expect(flagsOf(a), JSON.stringify(a)).toEqual([]);
    // Tingling at night, or fingers that go white and recover, isn't an infection.
    for (const signs of [["numb-m", "night"], ["white", "both"]]) expect(near(spot(2, "tip", "palm"), { red: [], start: ["slow"], when: ["rest"], signs })).not.toContain("felon");
    expect(near(spot(4, "mcp", "palm"), { red: [], start: ["slow"], when: ["stretch"], signs: ["cord"] })).not.toContain("infection");
  });
  it("wants a fall on the little finger side looked at sooner than a slow ache there", () => {
    expect(level(wrist("little", "back"), { start: ["fall"], when: ["twist"], signs: ["loose"] })).toMatch(/now|days/);
    expect(level(wrist("little", "side"), { start: ["slow"], when: ["twist"], signs: ["click"] })).toBe("gp");
  });
  // The words under a cause, whichever one someone opens, once their answers point to it.
  const goes = (id: string, a: Answers) => goFor(causes.find((c) => c.id === id)!, a)?.t ?? "";
  it("wants an X-ray for a teenager's fall, or a fall that hurts by the thumb", () => {
    for (const id of ["growth", "wrist-growth", "dequervain"]) expect(goes(id, { start: ["fall"], signs: ["young"] }), id).toMatch(/X-ray/);
    for (const sign of ["swell", "whole", "bruise"]) expect(goes("break", { start: ["fall"], signs: ["young", sign] }), sign).toMatch(/X-ray/);
  });
  it("wants an X-ray for a finger that's swollen and bruised, or popped, after a knock", () => {
    for (const swollen of ["swell", "whole"]) expect(goes("break", { start: ["fall"], signs: [swollen, "bruise"] })).toMatch(/X-ray/);
    expect(goes("collateral", { start: ["fall"], signs: ["pop", "swell"] })).toMatch(/X-ray/);
  });
  it("still says something about a whole finger swollen with no injury, and doesn't blame a jam on infection", () => {
    expect(goes("infection", { start: ["slow"], when: ["press"], signs: ["whole"] })).toMatch(/A&E today if/);
    expect(near(spot(3, "pip", "side"), { red: [], start: ["fall"], when: ["bend", "rest"], signs: ["whole", "bruise"] })).not.toContain("infection");
  });
  it("wants tingling with a sore neck looked at soon", () => expect(goes("elbow", { start: ["slow"], signs: ["neck", "numb-m"] })).toMatch(/urgent GP/));
  it("offers a broken scaphoid even when the fall has been forgotten", () => {
    for (const start of [[], ["slow"], ["pull"]]) for (const face of ["back", "side"] as const) expect(near(wrist("thumb", face), { red: [], start, when: ["weight", "grip"], signs: ["weak"] }), `${start} ${face}`).toContain("scaphoid");
  });
  it("doesn't put a broken scaphoid on a fingertip", () => expect(near(spot(3, "tip", "back"), { start: ["fall"], when: ["press"], signs: ["swell"] })).not.toContain("scaphoid"));
  it("never calls numbness after a fall carpal tunnel syndrome", () => expect(near(wrist("mid", "palm"), { start: ["fall"], when: ["rest"], signs: ["numb-m"] })).not.toContain("carpal"));
  it("puts a sprain after anything that needs seeing", () => {
    for (const side of ["thumb", "mid", "little"] as const) {
      const got = near(wrist(side, "back"), { start: ["fall"], when: ["weight", "bendb"], signs: ["swell", "bruise"] });
      if (got.includes("sprain")) expect(got.at(-1)).toBe("sprain");
    }
  });
  it("doesn't say an acute jam or a fall is wear or irritation", () => {
    expect(near(spot(3, "pip", "back"), { start: ["fall"], when: ["bend", "press"], signs: ["swell", "stiff"] })).not.toContain("capsule");
    expect(near(spot(1, "t-base", "side"), { start: ["fall"], when: ["pinch"], signs: ["swell"] })).not.toContain("thumb-oa");
  });
  it("tells fingers that go white and recover from ones that stay cold", () => expect(first(spot(3, "tip", "palm"), { red: [], start: ["slow"], signs: ["white", "both"] })).toBe("raynauds"));
  it("looks higher up when the neck hurts too", () => expect(first(spot(5, "tip", "palm"), { red: [], start: ["slow"], signs: ["numb-u", "neck"] })).toBe("elbow"));
  it("can ask about each of these wherever it matters", () => {
    const asks = (s: Spot) => questionsFor(s).flatMap((q) => q.options.map((o) => o.id));
    for (const { spots } of PLACES)
      for (const s of spots) {
        for (const id of ["odd", "cold", "hot", "cut", "severe"]) expect(asks(s), JSON.stringify(s)).toContain(id);
        if (s.digit && !/palm|hand/.test(s.part)) for (const id of ["whole", "stretch", "rest", "notip"]) expect(asks(s), `${s.part} ${id}`).toContain(id);
        for (const id of ["young", "pop", "numb-m"]) expect(asks(s), `${s.part} ${id}`).toContain(id);
        if (s.digit !== 1) expect(asks(s), s.part).toContain("numb-u");
      }
  });
});

// The owner found it told nearly everyone to see a physio or call 111, when most people have a small niggle.
describe("a small niggle", () => {
  const everywhere = PLACES.flatMap((g) => g.spots);
  const told = (s: Spot, a: Answers) => flagsOf(a).length > 0 || rank(s, a).likely.some((m) => goFor(m.cause, a));
  it("isn't told to see anyone, wherever it is", () => {
    for (const s of everywhere)
      for (const a of [
        { start: ["slow"], when: ["press"], signs: [] },
        { start: ["slow"], when: ["bend"], signs: ["stiff"] },
        { start: ["slow"], when: ["resist"], grip: ["crimp"], signs: ["swell"] },
        { start: ["pull"], when: ["resist", "press"], signs: [] },
        { when: ["grip"] },
      ])
        expect(told(s, { red: [], ...a }), JSON.stringify([s, a])).toBe(false);
  });
  it("isn't told to see anyone after a small knock on a finger", () => {
    for (const s of everywhere.filter((x) => x.digit > 1 && !/palm|hand|mcp/.test(x.part))) for (const signs of [[], ["swell"], ["bruise"]]) expect(told(s, { red: [], start: ["fall"], when: ["press", "bend"], signs }), JSON.stringify([s, signs])).toBe(false);
  });
  it("isn't offered an infection or a lost blood supply that nothing points to", () => {
    const grave = ["infection", "felon", "cut", "hot-joint", "skin-infection", "pressure", "artery"];
    for (const s of everywhere) {
      const { likely, also } = rank(s, { red: [], start: ["slow"], when: ["press", "resist"], signs: [] });
      expect([...likely, ...also].filter((m) => grave.includes(m.cause.id)), JSON.stringify(s)).toEqual([]);
    }
    // Where one is worth a mention, it isn't the first thing said.
    expect(first(spot(4, "prox", "palm"), { red: [], start: ["slow"], when: ["resist", "press", "stretch"], grip: ["crimp"], signs: ["stiff", "swell"] })).toBe("sheath");
  });
  it("is told once the answers point to something", () => {
    expect(told(spot(4, "prox", "palm"), { red: [], start: ["pull"], when: ["resist"], signs: ["pop"] })).toBe(true);
    expect(told(spot(3, "pip", "side"), { red: [], start: ["fall"], when: ["press"], signs: ["swell", "bruise"] })).toBe(true);
    expect(told(spot(0, "wrist-thumb", "back"), { red: [], start: ["fall"], when: ["press"], signs: [] })).toBe(true);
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
