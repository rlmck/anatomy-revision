// Traces the paths that signals take through the 3D body, for the journey, and writes src/journey/roads.json.
// In the limbs they follow the middle of the model's own nerves. In the brain and cord, where the model has no tracts,
// they go through points placed by eye on slices of the model (STEM), between parts it does have. Run: node tools/atlas/roads.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

await MeshoptDecoder.ready;
const S = JSON.parse(readFileSync("src/atlas/structures.json", "utf8"));
function open(name) {
  const buf = readFileSync(`public/atlas/${S.files[name][0]}`);
  const n = buf.readUInt32LE(0);
  const h = JSON.parse(buf.subarray(4, 4 + n));
  let at = 4 + n;
  const next = (k) => new Uint8Array(buf.subarray(at, (at += k)));
  const pos = new Uint16Array(h.v * 4);
  const idx = new Uint32Array(h.i);
  MeshoptDecoder.decodeVertexBuffer(new Uint8Array(pos.buffer), h.v, 8, next(h.bytes[0]));
  next(h.bytes[1]);
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), h.i, 4, next(h.bytes[2]));
  const point = (i) => [0, 1, 2].map((k) => h.lo[k] + (pos[i * 4 + k] / 65535) * h.size);
  const tris = h.pieces.map(() => []);
  for (let i = 0; i < idx.length; i += 3) tris[pos[idx[i] * 4 + 3]].push(idx[i], idx[i + 1], idx[i + 2]);
  return { point, of: (id) => h.pieces.flatMap(([s, role], i) => (!role && S.structures[s].id === id ? [tris[i]] : [])) };
}
const nerves = open("nerves");
const brain = open("brain");
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The middle line of a nerve between two points on it: the shortest way over its surface, moved in to the middle of the tube. */
function middle(id, from, to, step = 0.008) {
  const where = new Map();
  const pts = [];
  const near = [];
  const name = (i) => {
    const p = nerves.point(i);
    const k = p.map((x) => Math.round(x * 2e4)).join();
    if (!where.has(k)) {
      where.set(k, pts.length);
      pts.push(p);
      near.push(new Set());
    }
    return where.get(k);
  };
  for (const t of nerves.of(id)) for (let i = 0; i < t.length; i += 3) {
    const q = [name(t[i]), name(t[i + 1]), name(t[i + 2])];
    for (const a of q) for (const b of q) if (a !== b) near[a].add(b);
  }
  const closest = (p) => pts.reduce((best, q, i) => (dist(q, p) < dist(pts[best], p) ? i : best), 0);
  const [a, b] = [closest(from), closest(to)];
  const far = pts.map(() => Infinity);
  const back = [];
  far[a] = 0;
  const open = new Set([a]);
  while (open.size) {
    let i = -1;
    for (const k of open) if (i < 0 || far[k] < far[i]) i = k;
    open.delete(i);
    if (i === b) break;
    for (const k of near[i]) {
      const d = far[i] + dist(pts[i], pts[k]);
      if (d < far[k]) {
        far[k] = d;
        back[k] = i;
        open.add(k);
      }
    }
  }
  if (far[b] === Infinity) throw new Error(`${id}: no way from ${from} to ${to}`);
  const way = [b];
  while (way[0] !== a) way.unshift(back[way[0]]);
  // The tube's corners come in rings, so the middle is the average of those joined to each point on the way.
  const line = way.map((i) => {
    const ring = [i, ...near[i]].filter((k) => dist(pts[k], pts[i]) < 0.006);
    return [0, 1, 2].map((k) => ring.reduce((s, r) => s + pts[r][k], 0) / ring.length);
  });
  const out = [line[0]];
  for (const p of line) if (dist(p, out.at(-1)) > step) out.push(p);
  if (dist(line.at(-1), out.at(-1)) > step / 2) out.push(line.at(-1));
  return out;
}

/** The cord's middle, and half its width and depth, every centimetre. */
const cord = [];
{
  const all = brain.of("neuro:spinal-cord").flat().map(brain.point);
  for (let y = 1.54; y > 1.065; y -= 0.01) {
    const ring = all.filter((p) => Math.abs(p[1] - y) < 0.006);
    const [x, z] = [Math.max(...ring.map((p) => Math.abs(p[0]))), ring.map((p) => p[2])];
    cord.push([y, (Math.min(...z) + Math.max(...z)) / 2, x, (Math.max(...z) - Math.min(...z)) / 2]);
  }
}
/** The tops of the folds of a strip of cortex, spread along it from the middle of the head to the side. */
function crown(id, n) {
  const all = brain.of(id).flat().map(brain.point);
  const mid = [-0.02, 1.632, -0.01];
  const angle = (p) => Math.atan2(p[1] - mid[1], -(p[0] - mid[0]));
  const out = [];
  const [lo, hi] = [0.18, 1.75];
  for (let i = 0; i < n; i++) {
    const [a, b] = [hi - ((hi - lo) * i) / n, hi - ((hi - lo) * (i + 1)) / n];
    const some = all.filter((p) => angle(p) <= a && angle(p) > b);
    if (some.length) out.push(some.reduce((x, p) => (dist(p, mid) > dist(x, mid) ? p : x)));
  }
  return out;
}

const LEG = { sciatic: middle("neuro:sciatic-nerve", [-0.03, 0.978, -0.032], [-0.076, 0.54, -0.038]) };
const roads = {
  /** From beside the L5 opening to the muscle at the front of the shin. */
  toShin: [...LEG.sciatic, ...middle("neuro:common-fibular-nerve", [-0.076, 0.535, -0.04], [-0.123, 0.385, -0.047]), ...middle("neuro:deep-fibular-nerve", [-0.123, 0.38, -0.046], [-0.1, 0.27, -0.02]).slice(0, 14)],
  /** From the same place to the sole, under the ball of the big toe. */
  toSole: [...LEG.sciatic, ...middle("neuro:tibial-nerve", [-0.076, 0.535, -0.042], [-0.058, 0.058, -0.055]), ...middle("s:medial-plantar-nerve", [-0.057, 0.055, -0.055], [-0.068, 0.031, 0.023], 0.006), ...middle("s:digital-branches-medial-plantar", [-0.067, 0.031, 0.025], [-0.06, 0.02, 0.064], 0.006)],
  /** From the L3 opening to the front of the thigh. */
  toThigh: [...middle("neuro:femoral-nerve", [-0.039, 1.021, -0.018], [-0.078, 0.934, 0.019]), ...middle("neuro:femoral-nerve", [-0.077, 0.93, 0.021], [-0.063, 0.864, 0.041])],
};
const mm = (p) => p.map((x) => Math.round(x * 1e4) / 1e4);
const out = { cord: cord.map(mm), motor: crown("neuro:primary-motor-cortex", 26).map(mm), sensory: crown("neuro:primary-somatosensory-cortex", 20).map(mm), ...Object.fromEntries(Object.entries(roads).map(([k, v]) => [k, v.map(mm)])) };
writeFileSync(process.argv[2] ?? "src/journey/roads.json", `{\n${Object.entries(out).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
for (const [k, v] of Object.entries(out)) console.log(k, v.length, JSON.stringify(v[0]), JSON.stringify(v.at(-1)));
