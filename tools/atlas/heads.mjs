// Heads of muscles that the model gives no patch for. Each is a piece of the bone's own surface, along a line and as wide
// as `r`, in metres and in the app's axes. Where they go was checked against the cards, and by eye beside the others.
//   id, name, role (1 starts, 2 ends), bone, line, r
export const HEADS = [
  ["msk:biceps-brachii", "Short head of biceps brachii.or", 1, "Scapula.r", [[-0.1382, 1.3907, -0.0015], [-0.138, 1.388, -0.0065]], 0.0052],
  ["msk:biceps-femoris", "Short head of biceps femoris.or", 1, "Femur.r", [[-0.102, 0.7, -0.0165], [-0.0985, 0.675, -0.0171], [-0.0955, 0.64, -0.0182], [-0.0935, 0.6, -0.0202], [-0.0955, 0.56, -0.022]], 0.0032],
  ["msk:pronator-teres", "Ulnar head of pronator teres.or", 1, "Ulna.r", [[-0.2072, 1.078, -0.0315], [-0.2095, 1.0735, -0.0315]], 0.0033],
  ["msk:supinator", "Humeral head of supinator.or", 1, "Humerus.r", [[-0.2487, 1.111, -0.043], [-0.2475, 1.107, -0.04]], 0.0045],
];
/** What each patch above is stuck to, as the model would say. */
export const HEAD_BONE = new Map(HEADS.map(([, name, , bone]) => [name, bone]));

/** How far a point is from a line of points. */
function away([x, y, z], line) {
  let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const d = b.map((v, k) => v - a[k]);
    const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
    best = Math.min(best, Math.hypot(x - a[0] - t * d[0], y - a[1] - t * d[1], z - a[2] - t * d[2]));
  }
  return best;
}

/** Cuts the patches out of the bones. Takes and gives pieces as build.py writes them, with Blender's axes. */
export function heads(pieces) {
  return HEADS.map(([id, name, role, bone, at, r]) => {
    const b = pieces.find((p) => p.name === bone);
    const line = at.map(([x, y, z]) => [x, -z, y]);
    const near = (p) => away(p, line);
    const point = (i) => [0, 1, 2].map((k) => b.co[i * 3 + k]).concat([0, 1, 2].map((k) => b.no[i * 3 + k]));
    const half = (p, q) => p.map((v, k) => (v + q[k]) / 2);
    const [pts, known, ix] = [[], new Map(), []];
    const add = (p) => {
      const key = p.slice(0, 3).map((v) => Math.round(v * 1e6)).join();
      if (!known.has(key)) known.set(key, pts.push(p) - 1);
      return known.get(key);
    };
    /** Halves a triangle until its edge is smooth enough, then keeps the part of it in reach. */
    const cut = (t, left) => {
      const mid = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3);
      const size = Math.max(...t.map((p) => Math.hypot(...[0, 1, 2].map((k) => p[k] - mid[k]))));
      const d = near(mid);
      if (d > r + size) return;
      if (left && size > r * 0.4 && d + size > r) {
        const [ab, bc, ca] = [half(t[0], t[1]), half(t[1], t[2]), half(t[2], t[0])];
        for (const s of [[t[0], ab, ca], [ab, t[1], bc], [ca, bc, t[2]], [ab, bc, ca]]) cut(s, left - 1);
        return;
      }
      // What's left is trimmed along the edge of the reach, so the patch has a clean outline.
      const far = t.map((p) => near(p) - r);
      const kept = t.flatMap((p, i) => {
        const [q, a, b] = [t[(i + 1) % 3], far[i], far[(i + 1) % 3]];
        return [...(a <= 0 ? [p] : []), ...(a < 0 !== b < 0 ? [p.map((v, k) => v + ((q[k] - v) * a) / (a - b))] : [])];
      });
      for (let i = 1; i + 1 < kept.length; i++) ix.push(...[kept[0], kept[i], kept[i + 1]].map(add));
    };
    for (let i = 0; i < b.ix.length; i += 3) cut([0, 1, 2].map((k) => point(b.ix[i + k])), 5);
    const v = pts.length;
    if (!v) throw new Error(`${name} missed the bone`);
    const no = Float32Array.from(pts.flatMap((p) => p.slice(3).map((n) => n / Math.hypot(p[3], p[4], p[5]))));
    // A hair above the bone, like the model's own.
    const co = Float32Array.from(pts.flatMap((p, i) => p.slice(0, 3).map((c, k) => c + no[i * 3 + k] * 0.0005)));
    return { name, id, side: 1, role, kind: "ligament", v, t: ix.length / 3, co, no, ao: new Float32Array(v).fill(1), te: new Float32Array(v), ix: Uint32Array.from(ix) };
  });
}
