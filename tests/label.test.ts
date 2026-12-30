import { expect, it } from "vitest";
import { cards } from "../src/content";
import { DAY } from "../src/dates";
import { canLabel, choices, labelSteps, names, overlap, SCENES, seenFrom, targetOf, targetsIn, THIN } from "../src/label";
import { boneOf, partsOf } from "../src/atlas/anatomy";
import { shadeAnswer } from "../src/atlas/shades";
import { MOST_SHAPES } from "../src/atlas/viewer";
import { LABELS } from "../src/atlas/labels";
import { landmarkById } from "../src/atlas/structures";
import { pictures } from "../src/Plate";
import { buildRound, EVERYTHING } from "../src/practice";
import { type Rec, review } from "../src/schedule";
import { buildSession, changeMode, chooseLabels } from "../src/session";

const T = new Date(2026, 11, 23, 19).getTime();
const random = (seed = 7) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
const all = cards.filter((c) => canLabel(c.id));
const met = (ids: string[], knew = true) => new Map<string, Rec>(ids.map((id) => [id, review(undefined, id, knew, T - 9 * DAY)]));

it("can ask about most of the limbs", () => {
  const of = (topic: string) => all.filter((c) => c.topic === topic).length;
  expect(of("shoulder")).toBeGreaterThanOrEqual(11);
  expect(of("hip")).toBeGreaterThanOrEqual(9);
  expect(of("knee")).toBeGreaterThanOrEqual(9);
  expect(of("ankle")).toBeGreaterThanOrEqual(8);
  expect(of("arm")).toBeGreaterThanOrEqual(9);
  expect(of("upperbone")).toBeGreaterThanOrEqual(11);
  expect(of("lowerbone")).toBeGreaterThanOrEqual(11);
});

it("shows every scene, with a map of what's where that has each thing asked about in it", () => {
  for (const scene of Object.keys(SCENES)) {
    const p = pictures[scene]!;
    expect(p.map).toBeTruthy();
    expect(targetsIn(scene).length).toBeGreaterThan(1);
    // What can only be named always needs four names. Anything else can be tapped instead.
    for (const t of targetsIn(scene)) if (THIN.has(t.id) || landmarkById.has(t.id)) expect(choices(t.id, scene, random()), `${t.id} in ${scene}`).toHaveLength(4);
    for (const t of targetsIn(scene)) if (!cards.find((c) => c.id === t.id)) throw new Error(t.id);
  }
});

it("never offers two names that would both be right", () => {
  for (const scene of Object.keys(SCENES))
    for (const t of targetsIn(scene))
      for (let seed = 1; seed < 12; seed++) {
        const c = choices(t.id, scene, random(seed));
        expect(new Set(c).size).toBe(c.length);
        expect(c.filter((x) => names(t.id, x))).toEqual([t.id]);
        for (const a of c) for (const b of c) if (a !== b) expect(overlap(a, b), `${a} and ${b} in ${scene}`).toBe(false);
      }
});

it("says nothing about what's in a scene", () => {
  for (const [scene, { view }] of Object.entries(SCENES)) for (const t of targetsIn(scene)) expect(view.toLowerCase()).not.toContain(cards.find((c) => c.id === t.id)!.term.toLowerCase());
});

it("counts any one of a group as the group", () => {
  expect(names("msk:hamstrings", "msk:biceps-femoris")).toBe(true);
  expect(names("msk:biceps-femoris", "msk:semitendinosus")).toBe(false);
});

it("puts structures to label in a mixed session once some have been met, between the cards and the quiz", () => {
  const ids = all.slice(0, 8).map((c) => c.id);
  const s = buildSession(cards, met(ids), T, false, random());
  expect(s.steps.map((x) => x.kind).join(" ")).toMatch(/^(review )+(new )+(label ){3}(quiz ){4}game case$/);
  const chosen = chooseLabels(s, cards, met(ids), T, random());
  const asked = chosen.steps.filter((x) => x.kind === "label");
  expect(asked).toHaveLength(3);
  for (const x of asked) {
    expect(ids).toContain(x.id);
    expect(targetOf(x.id, x.scene!)).toBeTruthy();
  }
  expect(buildSession(cards, new Map(), T, false, random()).steps.some((x) => x.kind === "label")).toBe(false);
});

it("leaves labelling out of an all-flashcard or all-quiz session", () => {
  const recs = met(all.slice(0, 8).map((c) => c.id));
  for (const mode of ["cards", "quiz"] as const) {
    expect(buildSession(cards, recs, T, false, random(), mode).steps.some((x) => x.kind === "label")).toBe(false);
    const changed = changeMode(buildSession(cards, recs, T, false, random()), mode, cards);
    expect(changed.steps.some((x) => x.kind === "label")).toBe(false);
  }
});

it("asks about what was missed first", () => {
  const recs = met(all.slice(0, 10).map((c) => c.id));
  const s = buildSession(cards, recs, T, false, random());
  const id = all[9]!.id;
  const with1 = { ...s, steps: [{ kind: "review" as const, id, side: "term" as const, right: false }, ...s.steps] };
  expect(chooseLabels(with1, cards, recs, T, random()).steps.filter((x) => x.kind === "label").map((x) => x.id)).toContain(id);
});

it("makes a practice round of only what can be pointed to", () => {
  const s = buildRound({ from: cards.filter((c) => c.topic === "shoulder"), filter: EVERYTHING, mode: "label", about: "" }, cards, new Map(), T, random());
  expect(s.steps.length).toBeGreaterThan(8);
  expect(s.steps.every((x) => x.kind === "label" && canLabel(x.id))).toBe(true);
  expect(labelSteps(["found:supine"], 4, random())).toEqual([]);
});

it("can show every picture in 3D", () => {
  expect(Object.keys(LABELS).sort()).toEqual(Object.keys(SCENES).sort());
});

it("shades the right part and the wrong one chosen, whatever the two are", () => {
  for (const scene of Object.keys(SCENES))
    for (const t of targetsIn(scene)) {
      expect(shadeAnswer(t.id).shapes.some((s) => s.part === 1)).toBe(false);
      for (const wrong of choices(t.id, scene, random()).filter((x) => x !== t.id)) {
        const { of, shapes } = shadeAnswer(t.id, wrong);
        expect(shapes.length).toBeLessThanOrEqual(MOST_SHAPES);
        [t.id, wrong].forEach((id, part) => {
          const why = `${id} in ${scene}, with ${wrong}`;
          if (!landmarkById.has(id)) return expect(partsOf(id).every((p) => of(p.id, 0, "body") === part), why).toBe(true);
          // A place on a bone is only its own stretch, and the shapes that mark it out are the ones that bone looks at.
          const by = of(boneOf(id)!.id, 0, "body");
          expect(["shapes", "others"], why).toContain(by);
          expect(shapes.some((s) => s.part === part && !!s.other === (by === "others")), why).toBe(true);
        });
      }
    }
});

it("leaves the sacrum clear to tap, with no ligament over it", () => {
  for (const scene of ["p1", "p2", "p4", "p5", "p7", "t3", "t4", "t6", "t7"]) expect(pictures[scene]!.ids!.filter((id) => /sacro-iliac/.test(id)), scene).toEqual([]);
});

it("says which way a turned picture faces, by the limb's own sides or the body's", () => {
  expect(seenFrom("k4", 90, 0)).toBe("Now from the inner side");
  expect(seenFrom("k4", 270, 0)).toBe("Now from the outer side");
  expect(seenFrom("k3", 180, 0)).toBe("Now from behind");
  expect(seenFrom("p1", -90, 10)).toBe("Now from the right side");
  expect(seenFrom("p1", 495, 0)).toBe("Now from behind, turned to the left side");
  expect(seenFrom("a1", 0, -80)).toBe("Now from underneath");
});

it("asks for the MCL from the front, where it can be seen", () => {
  for (let seed = 1; seed < 30; seed++) expect(labelSteps(["msk:mcl"], 1, random(seed))[0]!.scene).toBe("k3");
});
