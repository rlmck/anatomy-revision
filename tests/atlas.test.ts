import { readdirSync, readFileSync } from "node:fs";
import { Vector3 } from "three";
import { expect, it } from "vitest";
import { ACTIONS, boneOf, filesFor, GRIPS, GROUPS, isNerve, isVessel, NERVES, onBody, partsOf, placeOf, PLACES, skullBone, type Sort, SPLIT, UNMARKED } from "../src/atlas/anatomy";
import { jointById, JOINTS, MOST_POINTS, pointsOf } from "../src/atlas/joints";
import { look, NONE } from "../src/atlas/looks";
import { MOTIONS, poseAt } from "../src/atlas/motions";
import { between, lean, MOVES, RIG, RIGS, rigs } from "../src/atlas/moves";
import { landmarks, SKULL, structureById, structures } from "../src/atlas/structures";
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

it("loads the files that everything picked is in, wherever it's opened", () => {
  const inFiles = (id: string, place: (typeof PLACES)[number]) => {
    const files = filesFor(place, partsOf(id));
    for (const p of partsOf(id)) expect(files.some((f) => p.at[f]), `${id} in ${place.id}: ${p.id}`).toBe(true);
    return files;
  };
  for (const place of PLACES) for (const id of [...structures.map((s) => s.id), ...Object.keys(GROUPS)]) inFiles(id, place);
  const at = (id: string) => PLACES.find((p) => p.id === id)!;
  expect(inFiles("msk:carpal-tunnel", at("hand"))).toEqual(["body", "nerves"]);
  expect(inFiles("s:coeliac-trunk", at("heart"))).toContain("vessels");
  // Nothing more than it has to.
  expect(filesFor(at("shoulder"), partsOf("msk:deltoid"))).toEqual(["body"]);
  expect(filesFor(null, [])).toEqual(["body"]);
});

it("has every bone of the skull, each on its own and found by searching", () => {
  const all = find("skull", 40).map((x) => x.id);
  for (const id of SKULL) {
    expect(structureById.get(id)?.kind, id).toBe("bone");
    expect(all, id).toContain(id);
    expect(placeOf(id)?.id, id).toBe("head");
  }
  // Pairs count twice: 8 in the cranium and 14 in the face.
  const count = (group: string) => SKULL.map((id) => skullBone(id)!).filter((b) => b.group === group).reduce((n, b) => n + (b.what.startsWith("A pair") ? 2 : 1), 0);
  expect([count("cranium"), count("face")]).toEqual([8, 14]);
  // The front of the nose isn't bone.
  expect(structureById.get("s:nasal-cartilages")?.kind).toBe("cartilage");
  expect(find("cheekbone")[0]?.id).toBe("msk:zygomatic-bones");
});

it("finds a structure or a card from a few letters, a slip or an everyday word", () => {
  const first = (q: string) => find(q)[0]?.id;
  expect(first("deltoid")).toBe("msk:deltoid");
  expect(first("supras")).toBe("msk:supraspinatus");
  expect(first("infraspinatis")).toBe("msk:infraspinatus");
  expect(find("collarbone").slice(0, 3).map((x) => x.id)).toContain("msk:clavicle");
  expect(first("hip joint")).toBe("msk:hip-joint");
  expect(first("knee joint")).toBe("msk:knee-joint");
  expect(find("knee joint").slice(0, 3).map((x) => x.id)).toContain("joint:knee");
  expect(find("zzzz")).toEqual([]);
  // A condition can be found by the name a clinician would use.
  expect(first("lateral epicondylitis")).toBe("cond:tennis-elbow");
  expect(first("ankle sprain")).toBe("cond:ankle-sprain");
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
  expect(find("peroneal nerve").map((x) => x.id)).toContain("neuro:superficial-fibular-nerve");
  expect(find("lateral antebrachial").map((x) => x.id)).toContain("s:lateral-antebrachial-cutaneous-nerve");
});

it("names each place a muscle starts or ends, and only for muscles whose card says more than one", () => {
  for (const [id, places] of Object.entries(SPLIT)) {
    const card = cardById.get(id)!;
    expect(places.length, id).toBeGreaterThan(1);
    for (const p of places) expect(p.name, id).toMatch(p.role === 1 ? /^Origin: / : /^Insertion: /);
    expect(places[0]!.role === 1 ? card.origin : card.insertion, id).toBeTruthy();
  }
  for (const id of Object.keys(UNMARKED)) expect(cardById.get(id)?.origin, id).toBeTruthy();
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
    const shown = look({ place: null, layer: 1, on: NONE, parts, mode: "move", nerveIds: [], whole });
    for (const [s, role, rig] of pieces) {
      const l = shown(structures[s]!, role as 0 | 1 | 2, "body");
      if (rig === RIG.still && !role && (l.solid || l.ghost)) expect(whole.includes(structures[s]!.id) || /hip-bone|acetabular|coccyx|pubic/.test(structures[s]!.id), `${id}: ${structures[s]!.id}`).toBe(true);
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
  for (const m of Object.values(MOVES)) expect(rigs(m.to)).toHaveLength(RIGS);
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

it("gives every joint its bones, a place to point at and a type that has a card", () => {
  expect(new Set(JOINTS.map((j) => j.id)).size).toBe(JOINTS.length);
  for (const j of JOINTS) {
    expect(j.id.startsWith("j:") ? !cardById.has(j.id) && !!j.what : cardById.has(j.id) && !j.what, j.id).toBe(true);
    if (j.type) {
      expect(cardById.get(j.type)?.topic, j.id).toBe("jointclass");
      // The words and the card they lead to agree.
      expect(j.what!.toLowerCase(), j.id).toContain(cardById.get(j.type)!.term.toLowerCase().replace(/ joint$/, ""));
    }
    for (const b of [...j.bones, ...(j.clear ?? [])]) expect(structureById.has(b), `${j.id}: ${b}`).toBe(true);
    for (const [x, , , r] of j.at) expect(x <= 0 && Math.abs(r) < 0.04, j.id).toBe(true);
    expect(placeOf(j.id), j.id).toBeTruthy();
    expect(find(j.name).map((f) => f.id), j.id).toContain(j.id);
  }
  expect(JOINTS.filter((j) => !j.small).length).toBeGreaterThan(18);
  expect(pointsOf(JOINTS, [0, 1, 0]).length).toBe(MOST_POINTS);
  // They're the joints' own points, which is how the atlas knows which ones are coloured in.
  const all = new Set(JOINTS.flatMap((j) => j.at));
  expect(pointsOf(JOINTS, [0, 1, 0]).every((p) => all.has(p))).toBe(true);
  // Every joint with a card about where bones meet is there to be found. The shoulder blade only slides on the ribs, so it isn't one.
  for (const id of Object.keys(GROUPS)) if (/-joint$/.test(id) && id !== "msk:scapulothoracic-joint") expect(jointById.has(id), id).toBe(true);
});

it("fades back whatever isn't picked out", () => {
  const place = PLACES.find((p) => p.id === "shoulder")!;
  const see = (...on: Sort[]) => (id: string) => look({ place, layer: 1, on: new Set(on), parts: [], mode: "place", nerveIds: [] })(structureById.get(id)!, 0, "body");
  expect(see()("msk:deltoid")).toEqual({ solid: 1 });
  expect(see("muscles")("msk:deltoid")).toEqual({ solid: 1 });
  expect(see("muscles")("msk:humerus").faint).toBeGreaterThan(0.4);
  expect(see("bones")("msk:humerus")).toEqual({ solid: 1 });
  expect(see("bones")("msk:deltoid").solid).toBe(0);
  expect(see("joints")("s:acromioclavicular-ligament").solid).toBe(0);
  expect(see("bones", "muscles")("msk:humerus")).toEqual(see("bones", "muscles")("msk:deltoid"));
});
