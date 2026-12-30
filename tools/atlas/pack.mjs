// Compresses what build.py wrote into the files the app downloads, and lists every structure for search and the atlas.
//   node tools/atlas/pack.mjs <parts.json> <rawdir> <list.json>
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";
import { BRANCHES } from "./branches.mjs";
import { HEAD_BONE, heads } from "./heads.mjs";

const [partsFile, raw, listFile] = process.argv.slice(2);
const OUT = "public/atlas";
const PACKS = ["body", "nerves", "vessels", "heart", "lungs", "brain"];
const { structures, patches } = JSON.parse(readFileSync(partsFile, "utf8"));
const wanted = new Set([...structures.flatMap((s) => s.objects), ...Object.values(patches).flat()]);
await MeshoptEncoder.ready;
mkdirSync(OUT, { recursive: true });

/** The mass over the sacrum in this mesh is multifidus, by comparison with a labelled plate. */
const NAMES = { "s:rotatores": "Multifidus and rotatores" };
const found = [...new Map(structures.map((s) => [s.id, s])).values()].map((s) => ({ id: s.id, name: NAMES[s.id] ?? s.name, kind: s.kind, layer: s.layer, packs: structures.filter((x) => x.id === s.id).map((x) => x.pack) }));
// The packs name a structure by its place in this list, so each one keeps its place and a new one takes a gap or goes last.
// Otherwise one new nerve would change every file, and phones would download the whole body again.
const before = JSON.parse(readFileSync("src/atlas/structures.json", "utf8")).structures.map((s) => s.id);
const fresh = found.filter((s) => !before.includes(s.id));
const list = [...before.map((id) => found.find((s) => s.id === id) ?? fresh.shift()), ...fresh].filter(Boolean);
for (const { how, from, whole, id } of BRANCHES) if (from) Object.assign(list.find((s) => s.id === id), { how, from, ...(whole && { whole }) });
const index = new Map(list.map((s, i) => [s.id, i]));
const box = new Map(); // structure -> bounds, per pack
const oct = (x, y, z) => {
  const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1);
  let [a, b] = [x * s, y * s];
  if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
  return [Math.round((a * 0.5 + 0.5) * 255), Math.round((b * 0.5 + 0.5) * 255)];
};

/**
 * The model calls whichever end is nearer the trunk the origin, and sometimes the other way round. Every muscle here was
 * looked at beside its card (node tools/atlas/plates.mjs draws them: see attachments in scenes.ts) and these put right.
 * 1 is an origin, 2 is an insertion, and 0 leaves out a patch that no card backs up.
 */
const ENDS = [
  ["msk:pectoralis-major", /^Sternocostal/, 1],
  ["msk:trapezius", /\.er$/, 1],
  ["msk:trapezius", /\.or$/, 2],
  ["msk:serratus-anterior", /\.e\d*r$/, 1],
  ["msk:serratus-anterior", /\.or$/, 2],
  ["msk:latissimus-dorsi", /\.er$/, 0],
  ["msk:external-oblique", /\.o[45]r$/, 2],
  ["msk:internal-oblique", /\.o([124]?)r$/, 2],
  ["msk:rectus-abdominis", /\.or$/, 2],
  ["msk:rectus-abdominis", /\.er$/, 0],
  ["s:extensor-carpi-ulnaris", /\.er$/, 0],
  ["msk:opponens-pollicis", /\.o1r$/, 0],
];
/** Muscles that share a card. The others have no card to check their ends against, so they're shown without them. */
const CARDED = /^(msk:|cardio:)|^s:(flexor-carpi|extensor-carpi|palmaris-longus|abductor-pollicis-brevis|flexor-pollicis-brevis|opponens-pollicis|iliacus|psoas-major|adductor-(longus|brevis|magnus)|pectineus|gracilis|vastus)/;
const endOf = (p) => (!p.role ? 0 : !CARDED.test(p.id) ? -1 : (ENDS.find(([id, n]) => id === p.id && n.test(p.name))?.[2] ?? p.role) || -1);

/** What each bone moves with when a joint is bent: 0 stays still. The app turns a whole group about its joint. See src/atlas/moves.ts. */
const RIGS = [
  [12, /^Clavicle/],
  [1, /^(Scapula|Glenoid labrum|Acromio|Coraco)/],
  [2, /^(Humerus)/],
  [3, /^(Ulna)\b/],
  [4, /^(Radius)\b/],
  [5, /finger of hand|metacarpal bone|^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone/],
  [6, /^Femur/],
  [7, /^(Tibia|Fibula|Patella)\b|meniscus/],
  [8, /^Talus/],
  [9, /^(Calcaneus|Navicular|Cuboid|.*cuneiform)|metatarsal bone|finger of foot|Sesamoid/],
  [10, /^(Parietal|Temporal|Zygomatic|Nasal|Lacrimal|Palatine|Inferior nasal concha) bone|^(Nasal septal|Lateral process of nasal|Major alar)/],
  [10, /^(Vertebra|Atlas|Axis|Intervertebral|Nucleus|.*rib\b|.*rib\.|Manubrium|Body of sternum|Xiphoid|Costal|.*bone$|Mandible|Maxilla|Vomer|Upper|Lower|Sacrum)/],
];
const parentOf = new Map(JSON.parse(readFileSync(listFile, "utf8")).o.map((o) => [o[0], o[2]]).concat([...HEAD_BONE]));
const rigOf = (name) => {
  if (/^First metacarpal/.test(name)) return 11;
  // Each bone of a finger is its own group, so that the fingers bend.
  const [, bone, finger] = name.match(/^(Proximal|Middle|Distal) phalanx of (\w+) finger of hand/) ?? [];
  if (finger === "first") return bone === "Proximal" ? 25 : 26;
  if (finger) return 13 + ["second", "third", "fourth", "fifth"].indexOf(finger) * 3 + ["Proximal", "Middle", "Distal"].indexOf(bone);
  return RIGS.find(([, re]) => re.test(name))?.[0] ?? 0;
};

/** What each object is part of now, which can be decided again without building the meshes again. */
const owner = new Map(structures.flatMap((s) => s.objects.map((o) => [`${s.pack}|${o}`, s.id])));
const files = {};
for (const pack of PACKS) {
  const meta = JSON.parse(readFileSync(`${raw}/${pack}.json`, "utf8"));
  const buf = readFileSync(`${raw}/${pack}.raw`);
  let at = 0;
  const take = (Type, n) => {
    const a = new Type(buf.buffer.slice(buf.byteOffset + at, buf.byteOffset + at + n * 4));
    at += n * 4;
    return a;
  };
  const read = meta.map((m) => ({ ...m, co: take(Float32Array, m.v * 3), no: take(Float32Array, m.v * 3), ao: take(Float32Array, m.v), te: take(Float32Array, m.v), ix: take(Uint32Array, m.t * 3) }));
  // A muscle that has been given a card since the meshes were built has a new id, and its ends go with it.
  const renamed = new Map(read.filter((p) => !p.role).map((p) => [p.id, owner.get(`${pack}|${p.name}`)]));
  // An end belongs to whatever muscle its mesh is part of, which isn't always the one the model names it after.
  const mesh = (p) => owner.get(`${pack}|${p.role ? p.name.replace(/\.[eo]\d*r$/, ".r") : p.name}`);
  const pieces = [...read.filter((p) => wanted.has(p.name)).map((p) => ({ ...p, id: mesh(p) || (index.has(p.id) ? p.id : renamed.get(p.id)) || p.id })), ...(pack === "body" ? heads(read) : [])].map((p) => ({ ...p, role: endOf(p) })).filter((p) => p.role >= 0);
  // A couple of the model's meshes have one point left far from the rest. Its triangles would be long spikes.
  for (const p of pieces)
    for (let k = 0; k < 3; k++) {
      const by = Array.from({ length: p.v }, (_, i) => i).sort((a, b) => p.co[a * 3 + k] - p.co[b * 3 + k]);
      const at = (i) => p.co[by[i] * 3 + k];
      const stray = at(1) - at(0) > 0.06 ? by[0] : at(p.v - 1) - at(p.v - 2) > 0.06 ? by[p.v - 1] : -1;
      if (stray < 0) continue;
      const keep = [];
      for (let i = 0; i < p.ix.length; i += 3) if (p.ix[i] !== stray && p.ix[i + 1] !== stray && p.ix[i + 2] !== stray) keep.push(p.ix[i], p.ix[i + 1], p.ix[i + 2]);
      p.ix = new Uint32Array(keep);
      p.t = keep.length / 3;
      for (let j = 0; j < 3; j++) p.co[stray * 3 + j] = p.co[by[Math.floor(p.v / 2)] * 3 + j];
    }
  // Blender's up is z and forwards is -y. The app's are y and z.
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const p of pieces) {
    for (const a of [p.co, p.no])
      for (let i = 0; i < a.length; i += 3) {
        const [y, z] = [a[i + 1], a[i + 2]];
        a[i + 1] = z;
        a[i + 2] = -y;
      }
    const b = box.get(`${p.id}|${pack}`) ?? [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.co.length; i += 3)
      for (let k = 0; k < 3; k++) {
        const v = p.co[i + k];
        lo[k] = Math.min(lo[k], v);
        hi[k] = Math.max(hi[k], v);
        if (!p.role) {
          b[k] = Math.min(b[k], v);
          b[k + 3] = Math.max(b[k + 3], v);
        }
      }
    if (!p.role) box.set(`${p.id}|${pack}`, b);
  }
  const size = Math.max(...hi.map((h, k) => h - lo[k]));
  const nv = pieces.reduce((n, p) => n + p.v, 0);
  const nt = pieces.reduce((n, p) => n + p.t, 0);
  const pos = new Uint16Array(nv * 4);
  const att = new Uint8Array(nv * 4);
  // Midline pieces come last, so the mirrored copy can stop before them.
  pieces.sort((a, b) => b.side - a.side);
  const idx = new Uint32Array(nt * 3);
  let v0 = 0;
  let t0 = 0;
  let paired = 0;
  const table = [];
  for (const [n, p] of pieces.entries()) {
    // A patch rides on the bone it is stuck to, which is its parent in the model.
    table.push([index.get(p.id), p.role, rigOf(p.role ? (parentOf.get(p.name) ?? "") : p.name)]);
    const [remap, unique] = MeshoptEncoder.reorderMesh(p.ix, true, true);
    for (let i = 0; i < p.v; i++) {
      const to = remap[i];
      if (to === 0xffffffff) continue;
      const j = (v0 + to) * 4;
      for (let k = 0; k < 3; k++) pos[j + k] = Math.round(((p.co[i * 3 + k] - lo[k]) / size) * 65535);
      pos[j + 3] = n;
      [att[j], att[j + 1]] = oct(p.no[i * 3], p.no[i * 3 + 1], p.no[i * 3 + 2]);
      att[j + 2] = Math.round(p.ao[i] * 255);
      att[j + 3] = Math.round(p.te[i] * 255);
    }
    for (let i = 0; i < p.ix.length; i++) idx[t0 * 3 + i] = p.ix[i] + v0;
    v0 += unique;
    t0 += p.t;
    if (p.side) paired = t0;
  }
  const a = MeshoptEncoder.encodeVertexBuffer(new Uint8Array(pos.buffer, 0, v0 * 8), v0, 8);
  const b = MeshoptEncoder.encodeVertexBuffer(att.subarray(0, v0 * 4), v0, 4);
  const c = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer, 0, t0 * 12), t0 * 3, 4);
  const head = Buffer.from(JSON.stringify({ v: v0, i: t0 * 3, paired: paired * 3, pairs: pieces.filter((p) => p.side).length, lo: lo.map((x) => +x.toFixed(5)), size: +size.toFixed(5), bytes: [a.length, b.length, c.length], pieces: table }));
  const pad = Buffer.alloc(4);
  pad.writeUInt32LE(head.length);
  const body = Buffer.concat([pad, head, a, b, c]);
  const name = `${pack}-${createHash("sha256").update(body).digest("hex").slice(0, 8)}.bin`;
  for (const f of readdirSync(OUT)) if (f.startsWith(`${pack}-`) && f !== name) unlinkSync(`${OUT}/${f}`);
  writeFileSync(`${OUT}/${name}`, body);
  files[pack] = [name, body.length];
  console.log(pack.padEnd(8), `${t0} triangles`.padStart(18), `${(body.length / 1024).toFixed(0)} KB`.padStart(9));
}
const r = (x) => +x.toFixed(4);
const ball = (b) => [0, 1, 2].map((k) => r((b[k] + b[k + 3]) / 2)).concat(r(Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2));
const boxesOf = (s) => [...s.packs.map((p) => box.get(`${s.id}|${p}`)), ...list.filter((x) => x.whole && x.from === s.id).flatMap(boxesOf)];
for (const s of list) {
  s.at = Object.fromEntries(s.packs.map((p) => [p, ball(box.get(`${s.id}|${p}`))]));
  // Together with the branches its card covers, for framing them all.
  if (list.some((x) => x.whole && x.from === s.id)) s.all = ball(boxesOf(s).reduce((a, b) => a.map((v, k) => (k < 3 ? Math.min(v, b[k]) : Math.max(v, b[k])))));
}
const marks = JSON.parse(readFileSync(`${raw}/landmarks.json`, "utf8")).map((m) => ({ id: m.id, name: m.name, at: [m.at[0], m.at[2], -m.at[1]], n: [m.normal[0], m.normal[2], -m.normal[1]].map(r) }));
writeFileSync("src/atlas/structures.json", `{\n"files": ${JSON.stringify(files)},\n"structures": [\n${list.map(({ packs, ...s }) => JSON.stringify(s)).join(",\n")}\n],\n"landmarks": [\n${marks.map((m) => JSON.stringify(m)).join(",\n")}\n]\n}\n`);
