// Gathers parts of the 3D body that only the tour of the brain needs: the lower branch of the trigeminal nerve, the muscles of the jaw and face,
// the heart and lungs, and the hippocampus and the fornix as two parts.   node tools/journey/more.mjs src/journey/ch/more.json
import { readFileSync, writeFileSync } from "node:fs"; import { createRequire } from "node:module";
const APP = process.cwd() + "/", need = createRequire(APP + "package.json");
const { MeshoptEncoder: E, MeshoptDecoder: D, MeshoptSimplifier: F } = await import(need.resolve("meshoptimizer")); await Promise.all([E.ready, D.ready, F.ready]);
const S = JSON.parse(readFileSync(APP + "src/atlas/structures.json"));
function pack(name) {
  const buf = readFileSync(APP + "public/atlas/" + S.files[name][0]), n = buf.readUInt32LE(0), h = JSON.parse(buf.subarray(4, 4 + n)); let at = 4 + n; const next = (k) => new Uint8Array(buf.subarray(at, (at += k)));
  const pos = new Uint16Array(h.v * 4), idx = new Uint32Array(h.i); D.decodeVertexBuffer(new Uint8Array(pos.buffer), h.v, 8, next(h.bytes[0])); next(h.bytes[1]); D.decodeIndexBuffer(new Uint8Array(idx.buffer), h.i, 4, next(h.bytes[2]));
  const pieces = h.pieces.map(([s, role], i) => ({ i, id: S.structures[s].id, role, pair: i < h.pairs, tris: [] })); for (let i = 0; i < idx.length; i += 3) pieces[pos[idx[i] * 4 + 3]].tris.push(idx[i], idx[i + 1], idx[i + 2]);
  return { pieces, P: (i) => [0, 1, 2].map((k) => h.lo[k] + (pos[i * 4 + k] / 65535) * h.size) };
}
const packs = Object.fromEntries(["brain", "nerves", "body", "heart", "lungs"].map((k) => [k, pack(k)])), is = (re) => (p) => re.test(p.id) && !p.role;
// The fornix is filed under the hippocampus: it's the piece that reaches the middle.
const mid = (p) => p.tris.some((t) => Math.abs(packs.brain.P(t)[0]) < 0.004);
// name: [pack, which pieces, how much of the detail to keep, how far a point may move]
const GROUPS = {
  hippo: ["brain", (p) => p.id === "s:hippocampus" && !mid(p), 1], fornix: ["brain", (p) => p.id === "s:hippocampus" && mid(p), 1],
  jawNerve: ["nerves", is(/mandibular-nerve|buccal-nerve|lingual-nerve|inferior-alveolar-nerve|mental-nerve/), 0.45, 0.01],
  chew: ["body", is(/s:masseter|s:temporalis/), 0.6, 0.01],
  brow: ["body", is(/frontalis|orbicularis-oculi|corrugator|procerus/), 0.7, 0.01],
  smile: ["body", is(/orbicularis-oris|zygomaticus|risorius|depressor-|levator-(anguli|labii)|mentalis|nasalis/), 1],
  lungs: ["lungs", is(/-lobe$/), 0.12, 0.02], heart: ["heart", is(/atrium|ventricle|cardio:aorta|pulmonary-artery/), 0.05, 0.02],
};
const parts = [], chunks = [];
for (const [name, [pk, want, keep, err]] of Object.entries(GROUPS)) {
  const { pieces, P } = packs[pk], map = new Map(), pos = []; let idx = [];
  // Joined up by place, so that the surface is smooth and can be simplified.
  for (const p of pieces.filter(want)) for (const m of p.pair ? [1, -1] : [1]) for (let i = 0; i < p.tris.length; i += 3) {
    const t = [p.tris[i], p.tris[i + (m > 0 ? 1 : 2)], p.tris[i + (m > 0 ? 2 : 1)]].map((v) => { const q = P(v), k = p.i + ":" + m + ":" + q.map((x) => Math.round(x * 5e4)).join(); if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(q[0] * m, q[1], q[2]); } return map.get(k); });
    if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) idx.push(...t);
  }
  if (keep < 1) idx = [...F.simplify(new Uint32Array(idx), new Float32Array(pos), 3, Math.floor((idx.length * keep) / 3) * 3, err)[0]];
  const n = pos.length / 3, nor = new Float32Array(pos.length), I = new Uint32Array(idx);
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[c + k] - pos[a + k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) nor[q + k] += f[k]; }
  const lo = [0, 1, 2].map((k) => Math.min(...idx.map((i) => pos[i * 3 + k]))), size = Math.max(...[0, 1, 2].map((k) => Math.max(...idx.map((i) => pos[i * 3 + k])) - lo[k]));
  const V = new Uint8Array(n * 12), W = new DataView(V.buffer);
  for (let i = 0; i < n; i++) { const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { W.setUint16(i * 12 + k * 2, Math.max(0, Math.min(65535, Math.round(((pos[i * 3 + k] - lo[k]) / size) * 65535))), true); W.setInt8(i * 12 + 8 + k, Math.round((nor[i * 3 + k] / l) * 127)); } }
  const [remap, used] = E.reorderMesh(I, true, true), R = new Uint8Array(used * 12); for (let i = 0; i < n; i++) if (remap[i] < used) R.set(V.subarray(i * 12, i * 12 + 12), remap[i] * 12);
  const ev = E.encodeVertexBuffer(R, used, 12), ei = E.encodeIndexBuffer(new Uint8Array(I.buffer), I.length, 4); chunks.push(ev, ei); parts.push({ name, v: used, i: I.length, lo, size, bytes: [ev.length, ei.length] }); console.log(name, used, I.length / 3, ev.length + ei.length);
}
writeFileSync(process.argv[2], JSON.stringify({ parts, data: Buffer.concat(chunks).toString("base64") }));
