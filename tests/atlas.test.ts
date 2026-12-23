import { readdirSync, readFileSync } from "node:fs";
import { Vector3 } from "three";
import { expect, it } from "vitest";
import { ACTIONS, boneOf, GRIPS, GROUPS, isNerve, isVessel, NERVES, onBody, partsOf, placeOf, PLACES } from "../src/atlas/anatomy";
import { look } from "../src/atlas/looks";
import { MOTIONS, poseAt } from "../src/atlas/motions";
import { between, lean, MOVES, RIG, rigs } from "../src/atlas/moves";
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

it("gives every nerve and vessel a parent of its own kind, and no circles", () => {
  for (const s of structures) {
    if (!s.from) continue;
    const parent = structureById.get(s.from)!;
    expect(parent, s.id).toBeTruthy();
    expect(s.how, s.id).toMatch(/^[BCD]$/);
    expect(isNerve(s) ? isNerve(parent) : isVessel(s) && isVessel(parent), s.id).toBe(true);
    // Veins drain, and nothing else does.
    expect(s.how === "D", s.id).toBe(s.kind === "vein");
    const seen = new Set([s.id]);
    for (let up: typeof parent | undefined = parent; up; up = structureById.get(up.from ?? "")) {
      expect(seen.has(up.id), `${s.id} comes from itself`).toBe(false);
      seen.add(up.id);
    }
  }
  // A card about a nerve still covers its branches, and a branch is only itself.
  expect(partsOf("neuro:radial-nerve").map((s) => s.id)).toContain("s:posterior-interosseous-nerve");
  expect(partsOf("s:deep-branch-radial").map((s) => s.id)).toEqual(["s:deep-branch-radial", "s:posterior-interosseous-nerve"]);
  expect(find("peroneal nerve").map((x) => x.id)).toContain("s:superficial-fibular-nerve");
  expect(find("lateral antebrachial").map((x) => x.id)).toContain("s:lateral-antebrachial-cutaneous-nerve");
});

it("leaves nothing behind when a joint moves", () => {
  const file = readFileSync(`public/atlas/${readdirSync("public/atlas").find((f) => f.startsWith("body-"))}`);
  const pieces = (JSON.parse(file.subarray(4, 4 + file.readUInt32LE(0)).toString()) as { pieces: [number, number, number][] }).pieces;
  const ends = new Set(pieces.filter(([, role]) => role).map(([s, role]) => `${structures[s]!.id}/${role}`));
  for (const [id, moves] of Object.entries(ACTIONS)) {
    const parts = partsOf(id);
    const whole = parts.filter((p) => ![1, 2].every((role) => GRIPS[p.id]?.[role - 1] || ends.has(`${p.id}/${role}`))).map((p) => p.id);
    // A muscle drawn whole only bends with the trunk, so it can't be used for any other joint.
    if (whole.length) for (const m of moves) expect(m, `${id}: ${whole.join()}`).toMatch(/Trunk/);
    const shown = look({ place: null, layer: 1, nerves: false, vessels: false, parts, mode: "move", nerveIds: [], whole });
    for (const [s, role, rig] of pieces) {
      const l = shown(structures[s]!, role as 0 | 1 | 2, "body");
      if (rig === RIG.still && !role && (l.solid || l.ghost)) expect(whole.includes(structures[s]!.id) || /hip-bone|skull|acetabular|coccyx|pubic/.test(structures[s]!.id), `${id}: ${structures[s]!.id}`).toBe(true);
    }
  }
});

it("bends the trunk without bending the arms", () => {
  const [a, b] = [new Vector3(-0.2, 1.3, 0), new Vector3(-0.27, 0.8, 0.03)];
  const long = a.distanceTo(b);
  for (const pose of [{ spineX: 55 }, { spineZ: 26 }, { spineY: 34 }]) {
    const [p, q] = [a, b].map((v) => lean(v.clone(), RIG.humerus, pose)) as [Vector3, Vector3];
    expect(p.distanceTo(q)).toBeCloseTo(long, 5);
    expect(p.distanceTo(a)).toBeGreaterThan(0.02);
    expect(lean(new Vector3(-0.1, 0.5, 0), RIG.femur, pose).toArray()).toEqual([-0.1, 0.5, 0]);
  }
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
