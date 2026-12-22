import { expect, it } from "vitest";
import { ACTIONS, boneOf, GROUPS, NERVES, onBody, partsOf, placeOf, PLACES } from "../src/atlas/anatomy";
import { MOTIONS, poseAt } from "../src/atlas/motions";
import { between, MOVES, RIG, rigs } from "../src/atlas/moves";
import { landmarks, structureById, structures } from "../src/atlas/structures";
import { cardById, cards, topicById } from "../src/content";
import { find } from "../src/find";
import { pictures } from "../src/Plate";
import { colouring, REGIONS } from "../src/regions";

it("only names cards and structures that exist", () => {
  for (const s of structures) if (!s.id.startsWith("s:")) expect(cardById.has(s.id), s.id).toBe(true);
  for (const [id, parts] of Object.entries(GROUPS)) {
    expect(cardById.has(id), id).toBe(true);
    for (const p of parts) expect(structureById.has(p), `${id}: ${p}`).toBe(true);
  }
  for (const list of [NERVES, ACTIONS]) for (const id of Object.keys(list)) expect(partsOf(id).length, id).toBeGreaterThan(0);
  for (const ids of Object.values(NERVES)) for (const id of ids) expect(structureById.has(id), id).toBe(true);
  for (const l of landmarks) expect(boneOf(l.id), l.id).toBeTruthy();
  for (const p of PLACES) for (const t of p.topics) expect(topicById.has(t)).toBe(true);
});

it("has a place and a picture for every card on the body", () => {
  for (const c of cards)
    if (onBody(c.id)) {
      expect(placeOf(c.id), c.id).toBeTruthy();
      expect(pictures[c.id], c.id).toBeTruthy();
    }
});

it("finds a structure or a card from a few letters, a slip or an everyday word", () => {
  const first = (q: string) => find(q)[0]?.id;
  expect(first("deltoid")).toBe("msk:deltoid");
  expect(first("supras")).toBe("msk:supraspinatus");
  expect(first("infraspinatis")).toBe("msk:infraspinatus");
  expect(find("collarbone").slice(0, 3).map((x) => x.id)).toContain("msk:clavicle");
  expect(find("zzzz")).toEqual([]);
  // What there is to learn comes before what is only drawn.
  expect(find("nerve").slice(0, 8).every((x) => x.kind !== "part")).toBe(true);
});

it("keeps a belly on the bone it lies against", () => {
  expect([...between(RIG.scapula, RIG.radius)].sort()).toEqual([RIG.scapula, RIG.humerus, RIG.ulna, RIG.radius].sort());
  expect(between(RIG.still, RIG.shank).has(RIG.femur)).toBe(true);
});

it("starts and ends every movement where it says", () => {
  for (const m of Object.values(MOVES)) expect(rigs(m.to)).toHaveLength(13);
  for (const m of Object.values(MOTIONS)) {
    if (!m.loop) expect(poseAt(m, 1)).toEqual({ ...Object.fromEntries(Object.keys(m.from).map((k) => [k, 0])), ...m.to });
    for (const id of [...(m.pull ?? []), ...(m.whole ?? [])]) expect(structureById.has(id), id).toBe(true);
    for (const id of m.cards ?? []) if (id) expect(pictures[id], id).toBeTruthy();
  }
});

it("colours the map in as cards are met and learnt", () => {
  const none = colouring(() => 0);
  const learnt = colouring(() => 2);
  const met = colouring((id) => (id === "msk:deltoid" ? 1 : 0));
  for (const view of ["body-front", "body-back"]) for (const id of pictures[view]!.ids!) {
    expect(none(id), id).toBe(0);
    if (id.startsWith("msk:")) expect(learnt(id), id).toBe(1);
  }
  expect(met("msk:deltoid")).toBe(0.5);
  expect(REGIONS.every((r) => r.topics.every((t) => topicById.has(t)))).toBe(true);
});
