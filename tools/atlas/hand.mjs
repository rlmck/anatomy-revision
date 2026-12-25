// Compresses what hand.py wrote into the hand's own file, and lists its parts in src/atlas/hand.json.
//   node tools/atlas/hand.mjs <outdir of hand.py>
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { MeshoptEncoder } from "meshoptimizer";

const [dir] = process.argv.slice(2);
const OUT = "public/atlas";
const { pieces, fingers, ropes } = JSON.parse(readFileSync(`${dir}/hand.json`, "utf8"));
const buf = readFileSync(`${dir}/hand.raw`);
await MeshoptEncoder.ready;
let at = 0;
const take = (Type, n) => {
  const a = new Type(buf.buffer.slice(buf.byteOffset + at, buf.byteOffset + at + n * 4));
  at += n * 4;
  return a;
};
for (const p of pieces) Object.assign(p, { co: take(Float32Array, p.v * 3), no: take(Float32Array, p.v * 3), ao: take(Float32Array, p.v), ix: take(Uint32Array, p.t * 3) });
const oct = (x, y, z) => {
  const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1);
  let [a, b] = [x * s, y * s];
  if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
  return [Math.round((a * 0.5 + 0.5) * 255), Math.round((b * 0.5 + 0.5) * 255)];
};
const r = (x) => +x.toFixed(4);
const list = [...new Map(pieces.map((p) => [p.id, { id: p.id, name: p.name, kind: p.kind, layer: p.layer }])).values()];
const lo = [9, 9, 9];
const hi = [-9, -9, -9];
for (const s of list) {
  const b = [9, 9, 9, -9, -9, -9];
  for (const p of pieces) if (p.id === s.id) for (let i = 0; i < p.co.length; i++) [b[i % 3], b[(i % 3) + 3]] = [Math.min(b[i % 3], p.co[i]), Math.max(b[(i % 3) + 3], p.co[i])];
  s.at = { hand: [0, 1, 2].map((k) => r((b[k] + b[k + 3]) / 2)).concat(r(Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2)) };
  for (let k = 0; k < 3; k++) [lo[k], hi[k]] = [Math.min(lo[k], b[k]), Math.max(hi[k], b[k + 3])];
}
const size = Math.max(...hi.map((h, k) => h - lo[k]));
const nv = pieces.reduce((n, p) => n + p.v, 0);
const nt = pieces.reduce((n, p) => n + p.t, 0);
const pos = new Uint16Array(nv * 4);
const att = new Uint8Array(nv * 4);
const idx = new Uint32Array(nt * 3);
let [v0, t0] = [0, 0];
const table = [];
for (const [n, p] of pieces.entries()) {
  // A part is named by its place among the hand's own, which follow the rest of the body's in the app.
  table.push([list.findIndex((s) => s.id === p.id), 0, p.rig]);
  const [remap, unique] = MeshoptEncoder.reorderMesh(p.ix, true, true);
  for (let i = 0; i < p.v; i++) {
    if (remap[i] === 0xffffffff) continue;
    const j = (v0 + remap[i]) * 4;
    for (let k = 0; k < 3; k++) pos[j + k] = Math.round(((p.co[i * 3 + k] - lo[k]) / size) * 65535);
    pos[j + 3] = n;
    [att[j], att[j + 1]] = oct(p.no[i * 3], p.no[i * 3 + 1], p.no[i * 3 + 2]);
    att[j + 2] = Math.round(p.ao[i] * 255);
    att[j + 3] = 255;
  }
  for (let i = 0; i < p.ix.length; i++) idx[t0 * 3 + i] = p.ix[i] + v0;
  v0 += unique;
  t0 += p.t;
}
const a = MeshoptEncoder.encodeVertexBuffer(new Uint8Array(pos.buffer, 0, v0 * 8), v0, 8);
const b = MeshoptEncoder.encodeVertexBuffer(att.subarray(0, v0 * 4), v0, 4);
const c = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(idx.buffer, 0, t0 * 12), t0 * 3, 4);
const head = Buffer.from(JSON.stringify({ v: v0, i: t0 * 3, paired: t0 * 3, pairs: pieces.length, lo: lo.map((x) => +x.toFixed(5)), size: +size.toFixed(5), bytes: [a.length, b.length, c.length], pieces: table }));
const pad = Buffer.alloc(4);
pad.writeUInt32LE(head.length);
const body = Buffer.concat([pad, head, a, b, c]);
const name = `hand-${createHash("sha256").update(body).digest("hex").slice(0, 8)}.bin`;
for (const f of readdirSync(OUT)) if (f.startsWith("hand-") && f !== name) unlinkSync(`${OUT}/${f}`);
writeFileSync(`${OUT}/${name}`, body);
const lines = (xs) => `[\n${xs.map((x) => JSON.stringify(x)).join(",\n")}\n]`;
writeFileSync("src/atlas/hand.json", `{\n"file": ${JSON.stringify([name, body.length])},\n"parts": ${lines(list)},\n"fingers": ${lines(fingers)},\n"ropes": ${lines(ropes)}\n}\n`);
console.log(name, `${t0} triangles`, `${(body.length / 1024).toFixed(0)} KB`);
