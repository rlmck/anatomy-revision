// Gathers the parts of the 3D body that the ride goes past into one small file.
//   node tools/journey/world.mjs
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { deflateSync } from "node:zlib";
const APP = process.cwd() + "/";
const need = createRequire(APP + "package.json");
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await import(need.resolve("meshoptimizer"));
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const S = JSON.parse(readFileSync(APP + "src/atlas/structures.json"));
function pack(name) {
  const buf = readFileSync(APP + "public/atlas/" + S.files[name][0]);
  const n = buf.readUInt32LE(0);
  const h = JSON.parse(buf.subarray(4, 4 + n));
  let at = 4 + n;
  const next = (k) => new Uint8Array(buf.subarray(at, (at += k)));
  const pos = new Uint16Array(h.v * 4), idx = new Uint32Array(h.i);
  MeshoptDecoder.decodeVertexBuffer(new Uint8Array(pos.buffer), h.v, 8, next(h.bytes[0]));
  next(h.bytes[1]);
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), h.i, 4, next(h.bytes[2]));
  const pieces = h.pieces.map(([s, role], i) => ({ i, id: S.structures[s].id, role, pair: i < h.pairs, tris: [] }));
  for (let i = 0; i < idx.length; i += 3) pieces[pos[idx[i] * 4 + 3]].tris.push(idx[i], idx[i + 1], idx[i + 2]);
  return { pieces, P: (i) => [0, 1, 2].map((k) => h.lo[k] + (pos[i * 4 + k] / 65535) * h.size) };
}
const packs = { brain: pack("brain"), body: pack("body"), nerves: pack("nerves") };
// name: [pack, which pieces, both sides?]. A piece of the midbrain is filed under the cerebellum in the app's file.
const CRUS = 68; // found by its place, checked below
const is = (re) => (p) => re.test(p.id);
// [pack, which pieces, sides: 1 both, 0 the right only, -1 the left only, how much of the detail to keep]
const muscle = (re) => (p) => re.test(p.id) && !p.role;
const cn = (re) => ["brain", is(re), 1];
const GROUPS = {
  motor: ["brain", is(/primary-motor/), 1],
  sensory: ["brain", is(/primary-somato/), 1],
  frontal: ["brain", is(/frontal-lobe/), 1],
  parietal: ["brain", is(/parietal-lobe/), 1],
  temporal: ["brain", is(/temporal-lobe/), 1],
  occipital: ["brain", is(/occipital-lobe/), 1],
  deep: ["brain", is(/insula|limbic-lobe|amygdala/), 1],
  hippocampus: ["brain", is(/hippocampus/), 1],
  callosum: ["brain", is(/corpus-callosum/), 1],
  ganglia: ["brain", is(/basal-ganglia/), 1],
  thalamus: ["brain", is(/neuro:thalamus/), 1],
  hypothalamus: ["brain", is(/hypothalamus/), 1],
  pituitary: ["brain", is(/pituitary/), 1],
  ventricles: ["brain", is(/brain-ventricles/), 1],
  cerebellum: ["brain", (p) => p.id === "neuro:cerebellum" && !p.crus, 1],
  midbrain: ["brain", (p) => p.id === "neuro:midbrain" || p.crus, 1],
  pons: ["brain", is(/neuro:pons/), 1],
  medulla: ["brain", is(/medulla-oblongata/), 1],
  cn1: cn(/olfactory-nerve/), cn2: cn(/optic-nerve/), cn3: cn(/oculomotor/), cn4: cn(/trochlear/), cn5: cn(/trigeminal|ophthalmic-nerve|maxillary-nerve/), cn6: cn(/abducens/),
  cn7: ["brain", is(/facial-nerve/), 1, 0.5], cn8: cn(/vestibulocochlear/), cn9: cn(/glossopharyngeal/), cn10: ["brain", is(/vagus/), 1, 0.5], cn11: cn(/accessory-nerve/), cn12: cn(/hypoglossal/),
  cord: ["brain", is(/spinal-cord/), 1],
  spine: ["body", is(/vertebrae|msk:atlas|msk:axis|intervertebral-disc/), 1],
  pelvis: ["body", is(/hip-bone|msk:sacrum|coccyx/), 1],
  roots: ["nerves", is(/spinal-roots|cauda-equina/), 1],
  chain: ["nerves", is(/sympathetic-trunk/), 1, 0.12],
  armNerves: ["nerves", is(/roots-brachial|divisions-brachial|(upper|middle|lower)-trunk|cord|musculocutaneous|axillary|radial|median|ulnar|interosseous-nerve/), 1, 0.45],
  trunkNerves: ["nerves", is(/intercostal/), 1, 0.3],
  legNerves: ["nerves", is(/femoral-nerve|obturator|sciatic|tibial-nerve|common-fibular-nerve|superficial-fibular|deep-fibular|saphenous|plantar/), 1, 0.45],
  skull: ["body", is(/(parietal|temporal|zygomatic|nasal)-bones|frontal-bone|occipital-bone|sphenoid-bone|maxilla|mandible/), 1, 0.35],
  skeleton: ["body", is(/true-ribs|false-ribs|floating-ribs|costal-cartilages|msk:sternum|clavicle|scapula$|humerus|msk:radius|msk:ulna|metacarpals|phalanges-hand|scaphoid/), 1, 0.4],
  leftLeg: ["body", is(/msk:femur|patella$|msk:tibia$|msk:fibula$|msk:talus|calcaneus|metatarsals|phalanges-foot|cuneiforms|cuboid|navicular/), -1, 0.5],
  femur: ["body", is(/msk:femur/), 0],
  patella: ["body", is(/msk:patella/), 0],
  shin: ["body", is(/msk:tibia$|msk:fibula$/), 0],
  foot: ["body", is(/msk:talus|calcaneus|metatarsals|phalanges-foot|cuneiforms|cuboid|navicular/), 0],
  tibialis: ["body", muscle(/^msk:tibialis-anterior$/), 0],
  calf: ["body", muscle(/gastrocnemius|soleus/), 0],
  shinMuscles: ["body", muscle(/fibularis-longus|extensor-digitorum-longus/), 0],
  toe: ["body", muscle(/extensor-hallucis-longus/), 0],
  quads: ["body", muscle(/rectus-femoris|vastus/), 0, 0.6],
  hamstrings: ["body", muscle(/biceps-femoris|semitendinosus|semimembranosus/), 0, 0.5],
  buttock: ["body", muscle(/gluteus-maximus/), 0, 0.6],
  deltoid: ["body", muscle(/^msk:deltoid/), 0, 0.5],
  biceps: ["body", muscle(/^msk:(biceps-brachii|brachialis)$/), 0, 0.5],
  triceps: ["body", muscle(/triceps-brachii/), 0, 0.5],
  diaphragm: ["body", muscle(/diaphragm/), 1, 0.5],
  nerves: ["nerves", is(/sciatic|tibial-nerve|common-fibular-nerve|superficial-fibular|sural|femoral-nerve/), 0],
  deepfib: ["nerves", is(/deep-fibular/), 0],
};
// The crus: the piece filed under the cerebellum that lies in front of the midbrain.
for (const p of packs.brain.pieces) if (p.id === "neuro:cerebellum") {
  let [x, y, z] = [0, 0, 0];
  for (const t of p.tris) { const q = packs.brain.P(t); x += q[0]; y += q[1]; z += q[2]; }
  const n = p.tris.length;
  p.c = [x / n, y / n, z / n];
  if (p.c[2] > -0.012 && p.c[1] > 1.595) (p.crus = true), console.log("crus", p.i, p.c.map((v) => v.toFixed(4)));
}
const [NA, NB] = [72, 36];
const shell = (re, c) => {
  const g = new Float32Array(NA * NB);
  const cell = (q) => { const [x, y, z] = q.map((v, k) => v - c[k]); const r = Math.hypot(x, y, z); return [Math.min(NA - 1, Math.floor(((Math.atan2(z, x) / Math.PI + 1) / 2) * NA)), Math.min(NB - 1, Math.floor((Math.acos(y / r) / Math.PI) * NB)), r]; };
  for (const p of packs.brain.pieces) if (re.test(p.id) && !p.crus) for (const t of p.tris) for (const m of p.pair ? [1, -1] : [1]) { const q = packs.brain.P(t); q[0] *= m; const [a, b, r] = cell(q); g[b * NA + a] = Math.max(g[b * NA + a], r); }
  return (q) => {
    const [a, b, r] = cell(q);
    let [top, w] = [0, 0];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const v = g[Math.max(0, Math.min(NB - 1, b + j)) * NA + ((a + i + NA) % NA)]; if (v) (top += v), w++; }
    return Math.round(255 * Math.max(0, Math.min(1, 1 - (top / w - r + 0.001) / 0.014)));
  };
};
const shells = [shell(/motor-cortex|somatosens|-lobe/, [0, 1.63, -0.02]), shell(/cerebellum/, [0, 1.585, -0.05])];
const fold = (q, small) => shells[small ? 1 : 0](q);
const parts = [];
let vAll = 0, iAll = 0;
const chunks = [];
for (const [name, [pk, want, both, keep = 1]] of Object.entries(GROUPS)) {
  const { pieces, P } = packs[pk];
  let idx = [];
  const map = new Map(), pos = [];
  // Each side is marked by its x, so a left and a right part can be coloured apart.
  for (const p of pieces.filter(want)) for (const m of both < 0 ? [-1] : p.pair && both ? [1, -1] : [1]) for (let i = 0; i < p.tris.length; i += 3) {
    const t = [p.tris[i], p.tris[i + (m > 0 ? 1 : 2)], p.tris[i + (m > 0 ? 2 : 1)]];
    for (const v of t) {
      const k = p.i + ":" + v * m;
      const key = v === 0 ? k + m : k;
      if (!map.has(key)) { const q = P(v); map.set(key, pos.length / 3); pos.push(q[0] * m, q[1], q[2]); }
      idx.push(map.get(key));
    }
  }
  if (keep < 1) idx = [...MeshoptSimplifier.simplifySloppy ? MeshoptSimplifier.simplify(new Uint32Array(idx), new Float32Array(pos), 3, Math.floor((idx.length * keep) / 3) * 3, 0.03)[0] : idx];
  const n = pos.length / 3;
  const nor = new Float32Array(pos.length);
  // Weld by position for the normals, so seams don't show.
  const weld = new Map(), w = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((c) => Math.round(pos[i * 3 + c] * 5e4)).join(); if (!weld.has(k)) weld.set(k, i); w[i] = weld.get(k); }
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const [ux, uy, uz, vx, vy, vz] = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2], pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    const f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) nor[w[v / 3] * 3 + k] += f[k];
  }
  const lo = [0, 1, 2].map((k) => { let m = 9; for (let i = k; i < pos.length; i += 3) m = Math.min(m, pos[i]); return m; });
  const size = Math.max(...[0, 1, 2].map((k) => { let m = -9; for (let i = k; i < pos.length; i += 3) m = Math.max(m, pos[i]); return m - lo[k]; }));
  let I = new Uint32Array(idx);
  const V = new Uint8Array(n * 12), D = new DataView(V.buffer);
  for (let i = 0; i < n; i++) {
    const j = w[i] * 3, l = Math.hypot(nor[j], nor[j + 1], nor[j + 2]) || 1;
    for (let k = 0; k < 3; k++) { D.setUint16(i * 12 + k * 2, Math.round(((pos[i * 3 + k] - lo[k]) / size) * 65535), true); D.setInt8(i * 12 + 8 + k, Math.round((nor[j + k] / l) * 127)); }
  }
  // How deep in a fold each point is, so the grooves can be dark: how far it lies below the outermost point that way.
  if (/motor|sensory|frontal|parietal|temporal|occipital|cerebellum/.test(name)) for (let i = 0; i < n; i++) V[i * 12 + 11] = fold([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], name === "cerebellum");
  const [remap, unique] = MeshoptEncoder.reorderMesh(I, true, true);
  const R = new Uint8Array(unique * 12);
  for (let i = 0; i < n; i++) if (remap[i] < unique) R.set(V.subarray(i * 12, i * 12 + 12), remap[i] * 12);
  const ev = MeshoptEncoder.encodeVertexBuffer(R, unique, 12), ei = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(I.buffer), I.length, 4);
  chunks.push(ev, ei);
  parts.push({ name, v: unique, i: I.length, lo, size, bytes: [ev.length, ei.length] });
  vAll += unique; iAll += I.length;
}
const head = Buffer.from(JSON.stringify(parts));
const len = Buffer.alloc(4);
len.writeUInt32LE(head.length);
const out = Buffer.concat([len, head, ...chunks]);
const name = `journey-${createHash("sha256").update(out).digest("hex").slice(0, 8)}.bin`;
for (const f of readdirSync("public/atlas")) if (f.startsWith("journey-")) rmSync("public/atlas/" + f);
writeFileSync("public/atlas/" + name, out); writeFileSync("src/journey/file.json", JSON.stringify({ file: name, bytes: out.length }) + "\n");
console.log(parts.map((p) => `${p.name} ${p.i / 3}`).join(", "));
console.log(vAll, "points", iAll / 3, "triangles", (out.length / 1e6).toFixed(2), "MB");

// The figure on the small map: the body's outline from behind, with the right on the right.
{
  const [W, H, k] = [150, 400, 400 / 1.8];
  const g = new Uint8Array(W * H);
  const { pieces, P } = packs.body;
  for (const p of pieces) for (const m of p.pair ? [1, -1] : [1]) for (let i = 0; i < p.tris.length; i += 3) {
    const t = [0, 1, 2].map((j) => { const q = P(p.tris[i + j]); return [W / 2 - q[0] * m * k, H - 6 - q[1] * k]; });
    const [x0, x1, y0, y1] = [Math.min(...t.map((q) => q[0])), Math.max(...t.map((q) => q[0])), Math.min(...t.map((q) => q[1])), Math.max(...t.map((q) => q[1]))];
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      const e = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      const s = [e(t[0], t[1]), e(t[1], t[2]), e(t[2], t[0])];
      if ((s.every((v) => v >= -0.7) || s.every((v) => v <= 0.7)) && x >= 0 && x < W && y >= 0 && y < H) g[y * W + x] = 1;
    }
  }
  const raw = Buffer.alloc(H * (W * 2 + 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { raw[y * (W * 2 + 1) + 1 + x * 2] = 255; raw[y * (W * 2 + 1) + 2 + x * 2] = g[y * W + x] * 255; }
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let q = 0; q < 8; q++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W); ih.writeUInt32BE(H, 4); ih.set([8, 4, 0, 0, 0], 8);
  writeFileSync("src/journey/figure.png", Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
