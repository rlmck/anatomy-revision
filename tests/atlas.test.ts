import { readdirSync, readFileSync } from "node:fs";
import { Euler, Vector3 } from "three";
import { expect, it } from "vitest";
import { ACTIONS, boneOf, filesFor, GRIPS, GROUPS, isNerve, isVessel, NERVES, onBody, partsOf, placeOf, PLACES, skullBone, type Sort, SPLIT, UNMARKED } from "../src/atlas/anatomy";
import { jointById, JOINTS, MOST_POINTS, pointsOf } from "../src/atlas/joints";
import { look, NONE } from "../src/atlas/looks";
import hand from "../src/atlas/hand.json";
import { MOTIONS, poseAt, PRESS } from "../src/atlas/motions";
import { between, lean, MOVES, type Pose, RIG, rigOfFinger, RIGS, rigs } from "../src/atlas/moves";
import { colourOf, drawnIn, type Part, partNamed, PARTS, paintFor, partsIn } from "../src/atlas/parts";
import pieces from "../src/atlas/pieces.json";
import { landmarkById, landmarks, type Pack, SKULL, structureById, structures } from "../src/atlas/structures";
import { MOST_PARTS, MOST_SHAPES } from "../src/atlas/viewer";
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
    // A hand on a hold is also carried along to stay on it.
    if (!m.loop) expect({ ...poseAt(m, 1), carryX: undefined, carryY: undefined, carryZ: undefined }).toEqual({ ...Object.fromEntries(Object.keys(m.from).map((k) => [k, 0])), ...m.to });
    for (const id of [...(m.pull ?? []), ...(m.whole ?? [])]) expect(structureById.has(id), id).toBe(true);
    for (const id of m.cards ?? []) if (id) expect(pictures[id], id).toBeTruthy();
  }
});

/** Where the bone ends at a fingertip, and the middle of a joint, once posed. */
const digit = (n: number) => hand.fingers.find((f) => f.finger === n)!;
const tip = (p: Pose, n: number) => new Vector3(...(digit(n).tip as [number, number, number])).applyMatrix4(rigs(p)[rigOfFinger(n, n === 1 ? 1 : 2)]!);
const knuckle = (p: Pose, n: number) => new Vector3(...(digit(n).joints[0]!.at as [number, number, number])).applyMatrix4(rigs(p)[n === 1 ? RIG.thumb : RIG.hand]!);
/** How far a point is in front of the palm, in millimetres, and how far towards the little finger. */
const inFront = (p: Pose, v: Vector3) => 1000 * v.clone().sub(knuckle(p, 2)).dot(new Vector3(-0.0819, 0.3311, 0.94));

it("takes the thumb across the front of the palm to meet a fingertip, never behind a finger", () => {
  const opposition = MOTIONS.opposition!;
  for (let k = 0; k <= 1; k += 0.05) expect(inFront(poseAt(opposition, k), tip(poseAt(opposition, k), 1)), `${k}`).toBeGreaterThan(8);
  expect(tip(opposition.to, 1).distanceTo(tip(opposition.to, 5)) * 1000).toBeLessThan(20);
  // Not just bending: it lifts off the palm, and turns.
  expect(opposition.to.thumbOut).toBeGreaterThan(20);
  expect(opposition.to.thumbTurn).toBeGreaterThan(20);
  const circle = MOTIONS["thumb-circle"]!.to;
  expect(tip(circle, 1).distanceTo(tip(circle, 2)) * 1000).toBeLessThan(22);
});

it("keeps the fingertips on the hold through every grip, at the angles measured in climbers", () => {
  const m = MOTIONS.grips!;
  for (let k = 0; k <= 1; k += 0.05) for (const n of [2, 3, 4, 5]) {
    const at = tip(poseAt(m, k), n).sub(PRESS).multiplyScalar(1000);
    expect(Math.abs(at.y + 3), `finger ${n} at ${k}`).toBeLessThan(5);
    expect(at.z, `finger ${n} at ${k}`).toBeLessThan(14);
    expect(at.z, `finger ${n} at ${k}`).toBeGreaterThan(-13);
  }
  const bend = (p: Pose, joint: "pip" | "dip", i: 1 | 2) => [2, 3, 4, 5].reduce((sum, n) => sum + p[`${joint}${n as 2}`]! + digit(n).rest[i]!, 0) / 4;
  const [open, half, full] = [m.from, m.through![0]!, m.to];
  // PMC11048272: middle joints 39, 70 and 87 degrees; end joints 10, -9 and -20.
  for (const [p, pip, dip] of [[open, 39, 10], [half, 70, -9], [full, 87, -20]] as const) {
    expect(Math.abs(bend(p, "pip", 1) - pip)).toBeLessThan(9);
    expect(Math.abs(bend(p, "dip", 2) - dip)).toBeLessThan(9);
  }
  // The thumb only locks over in a full crimp.
  expect(tip(poseAt(m, 1), 1).distanceTo(tip(poseAt(m, 1), 2)) * 1000).toBeLessThan(25);
  expect(tip(poseAt(m, 0.5), 1).distanceTo(tip(poseAt(m, 0.5), 2)) * 1000).toBeGreaterThan(30);
});

it("bends the wrist at two rows, and rocks the first row as the hand tilts", () => {
  const turned = (p: Pose, rig: number) => (new Euler().setFromRotationMatrix(rigs(p)[rig]!).x * 180) / Math.PI;
  expect(turned({ wrist: -60 }, RIG.scaphoid) / turned({ wrist: -60 }, RIG.hand)).toBeCloseTo(0.72, 2);
  expect(turned({ wrist: -60 }, RIG.lunate) / turned({ wrist: -60 }, RIG.hand)).toBeCloseTo(0.45, 2);
  // Forwards when tilted to the thumb's side, back when tilted to the other.
  expect(turned({ wristZ: -20 }, RIG.scaphoid)).toBeLessThan(-5);
  expect(turned({ wristZ: 30 }, RIG.scaphoid)).toBeGreaterThan(5);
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

/** Every list of parts, and the lists inside them. */
const lists = Object.entries(PARTS).flatMap(([id, parts]) => [[id, parts] as const, ...parts.flatMap((p) => (p.inside ? [[`${id} ${p.name}`, p.inside.parts] as const] : []))]);

it("names the parts of a structure from pieces the model really has, and only opens pages that exist", () => {
  const packs = Object.keys(pieces) as Pack[];
  for (const [id, parts] of lists) {
    expect(new Set(parts.map((p) => p.name)).size, id).toBe(parts.length);
    expect(parts.length, id).toBeLessThanOrEqual(MOST_PARTS);
    expect(parts.flatMap((p) => p.shapes ?? []).length, id).toBeLessThanOrEqual(MOST_SHAPES);
    for (const p of parts) {
      expect(!!(p.pieces || p.of || p.shapes?.length || p.mark), `${id}: ${p.name}`).toBe(true);
      expect(drawnIn(id.split(" ")[0]!, p, packs), `${id}: ${p.name}`).toBe(true);
      if (p.of) expect(structureById.has(p.of), p.of).toBe(true);
      if (p.opens) expect(structureById.has(p.opens) || landmarkById.has(p.opens), p.opens).toBe(true);
    }
  }
});

it("counts the pieces of each structure as the files do", () => {
  const packed = (pack: string) => {
    const file = readdirSync("public/atlas").find((f) => f.startsWith(`${pack}-`))!;
    const buf = readFileSync(`public/atlas/${file}`);
    return (JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString()) as { pieces: [number, number, number][] }).pieces.filter(([, role]) => !role).map(([s]) => structures[s]!.id);
  };
  for (const [pack, all] of Object.entries(pieces)) {
    const ids = packed(pack);
    for (const [id, names] of Object.entries(all as Record<string, string[]>)) expect(ids.filter((x) => x === id).length, `${pack} ${id}`).toBe(names.length);
  }
});

it("keeps the parts of a bone where they belong", () => {
  const middle = (id: string, name: string, into: number | null = null) => {
    const at = partsIn(id, into).find((p) => p.name === name)!.shapes!.flatMap((s) => [s.a, s.b ?? s.a]);
    return [0, 1, 2].map((k) => at.reduce((n, p) => n + p[k]!, 0) / at.length) as [number, number, number];
  };
  // The right side of the body has a smaller x, so medial is the bigger one.
  expect(middle("msk:humerus", "Medial epicondyle")[0]).toBeGreaterThan(middle("msk:humerus", "Lateral epicondyle")[0]);
  expect(middle("msk:humerus", "Trochlea")[0]).toBeGreaterThan(middle("msk:humerus", "Capitulum")[0]);
  expect(middle("msk:femur", "Medial condyle")[0]).toBeGreaterThan(middle("msk:femur", "Lateral condyle")[0]);
  expect(middle("msk:tibia", "Medial condyle")[0]).toBeGreaterThan(middle("msk:tibia", "Lateral condyle")[0]);
  expect(middle("msk:scapula", "Supraspinous fossa")[1]).toBeGreaterThan(middle("msk:scapula", "Infraspinous fossa")[1]);
  for (const id of ["msk:cervical-vertebrae", "msk:thoracic-vertebrae", "msk:lumbar-vertebrae"])
    partsIn(id).forEach((v, n) => {
      if (!v.inside) return;
      const [body, spine, over, under] = ["Body", "Spinous process", "Superior articular processes", "Inferior articular processes"].map((x) => middle(id, x, n) as number[]) as [number[], number[], number[], number[]];
      expect(body[2], v.name).toBeGreaterThan(spine[2]!);
      expect(over[1], v.name).toBeGreaterThan(under[1]!);
    });
  // Vertebrae go down the back in order.
  const down = [...partsIn("msk:cervical-vertebrae").slice(2), ...partsIn("msk:thoracic-vertebrae"), ...partsIn("msk:lumbar-vertebrae")].map((v) => v.inside!.view.at[1]);
  expect(down).toEqual([...down].sort((a, b) => b - a));
});

it("puts right the muscles the model has under each other's names", () => {
  const names = pieces.body as Record<string, string[]>;
  // Its "opponens" is the thin deep head, and its "deep head" is opponens, all along the bone.
  expect(names["msk:flexor-pollicis-brevis"]).toContain("Opponens pollicis muscle");
  expect(names["s:semispinalis"]).toContain("Spinalis capitis muscle");
  // The upper part of trapezius is called the ascending part in the model.
  const paint = paintFor("msk:trapezius")!;
  const called = (n: number) => names["msk:trapezius"]!.findIndex((x) => partsIn("msk:trapezius")[n]!.pieces!.test(x));
  expect(names["msk:trapezius"]![called(0)]).toMatch(/^Ascending/);
  expect(paint.of("msk:trapezius", called(0), "body")).toBe(0);
});

it("gives neighbouring parts different colours, and picks one out from the rest", () => {
  const sternum = partsIn("msk:sternum");
  expect(sternum.map((p: Part) => p.name)).toEqual(["Manubrium", "Body", "Xiphoid process"]);
  for (const [id, parts] of lists) {
    const all = parts.map((_, n) => colourOf(parts, n));
    all.forEach((c, n) => n && c && expect(c, `${id}: ${parts[n]!.name}`).not.toBe(all[n - 1]));
  }
  expect(paintFor("msk:sternum", 1)!.colours.filter(Boolean)).toHaveLength(1);
  expect(partNamed("msk:humerus", "msk:greater-tubercle")).toBe(1);
  // A lumbar nerve's branches are its own colour.
  const paint = paintFor("neuro:lumbar-plexus")!;
  const branch = structures.find((s) => s.whole && s.from === "neuro:femoral-nerve")!;
  expect(paint.of(branch.id, 0, "nerves")).toBe(0);
});
