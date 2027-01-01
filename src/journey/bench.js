// Three models that stand on their own, away from the body: fibres side by side, a junction between two cells, and the cord cut across.
import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hex, tissue, tubes, dice, V } from "./gfx.js";
import { GANGLION, inCord, L5 } from "./roads";

const r = dice(31);
const ones = (g) => { g.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(g.getAttribute("position").count).fill(1), 1)); return g; };
const join = (list) => {
  let n = 0, m = 0; for (const g of list) { n += g.getAttribute("position").count; m += (g.index ? g.index.count : g.getAttribute("position").count); }
  const [pos, nor, ix] = [new Float32Array(n * 3), new Float32Array(n * 3), new Uint32Array(m)]; let v = 0, q = 0;
  for (const g of list) { const c = g.getAttribute("position").count; pos.set(g.getAttribute("position").array, v * 3); nor.set(g.getAttribute("normal").array, v * 3); if (g.index) for (const i of g.index.array) ix[q++] = i + v; else for (let i = 0; i < c; i++) ix[q++] = i + v; v += c; }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeBoundingSphere();
  ones(g); { const f = g.getAttribute("aFold"); let at = 0; for (const x of list) { const a = x.getAttribute("aFold"); if (a) f.array.set(a.array, at); at += x.getAttribute("position").count; } }
  return g;
};
const ball = (p, k, sq = [1, 1, 1]) => { const g = new T.SphereGeometry(k, 26, 18); g.scale(...sq); g.translate(...p); return g; };
const pipe = (pts, f) => { const g = tubes([{ pts, r: typeof f === "function" ? f : () => f }], 14); return g; };
const curve = (a, m, b, n = 22) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), q = (p, s) => p.map((v, k) => v + (s[k] - v) * t); return q(q(a, m), q(m, b)); });

/** Where each model stands. */
export const RACE = [0, 3, 0], JOIN = [0, 3.4, 0];
/** Where the cord is cut across: in the lower back's part of it, where the grey matter is biggest. */
export const CUT = L5 + 0.02;
export const HALF = 0.034;

export function benches({ geo, part, show }) {
  /* ---------- fibres, side by side ---------- */
  const [X, Y, Z] = RACE, end = HALF, NODE = 0.0085;
  const wraps = (y, z, rad, gap, off = 0) => { const list = []; for (let x = -end + off; x < end - 0.001; x += gap) { const a = Math.max(-end, x) + gap * 0.04, b = Math.min(end, x + gap) - gap * 0.04; if (b - a < 0.001) continue;
      // Rounded at each end, where the layers of the wrapping stop one after another.
      const pts = Array.from({ length: 27 }, (_, i) => { const k = i < 10 ? 0.15 * (i / 10) ** 2 : i > 16 ? 1 - 0.15 * ((26 - i) / 10) ** 2 : 0.15 + 0.7 * ((i - 10) / 6); return [X + a + (b - a) * k, Y + y, Z + z]; }), L = b - a;
      list.push(tubes([{ pts, at: pts.map((p) => p[0] - X - a), r: (_, s) => { const q = Math.max(0, 1 - Math.min(s, L - s) / (L * 0.15)); return rad * (0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - q * q))) * (0.97 + 0.03 * Math.cos((s / L - 0.5) * 3)); } }], 22)); } return list; };
  const along = (y, z) => Array.from({ length: 60 }, (_, i) => [X - end + (2 * end * i) / 59, Y + y, Z + z]);
  geo.axonFast = join([pipe(along(0.0125, 0), 0.0008)]); geo.wrapFast = join(wraps(0.0125, 0, 0.0021, NODE));
  geo.schwann = join(Array.from({ length: 8 }, (_, i) => { const g = new T.SphereGeometry(0.0011, 30, 20); g.scale(1.9, 0.72, 1.15); g.translate(X - end + NODE * (i + 0.5), Y + 0.0125 + 0.00205, Z + 0.0006); return g; }));
  geo.axonSlow = join([pipe(along(0.0035, 0), 0.0006)]);
  geo.axonBrain = join([pipe(along(-0.0065, 0.002), 0.0006), pipe(along(-0.0105, -0.002), 0.0006), pipe(along(-0.0145, 0.002), 0.0006)]);
  geo.wrapBrain = join([...wraps(-0.0065, 0.002, 0.0015, NODE, 0.004), ...wraps(-0.0105, -0.002, 0.0015, NODE, 0.004), ...wraps(-0.0145, 0.002, 0.0015, NODE, 0.004)]);
  {
    const c = [X + 0.0005, Y - 0.0108, Z + 0.0085], arms = [];
    for (const [y, z] of [[-0.0065, 0.002], [-0.0105, -0.002], [-0.0145, 0.002]]) for (const x of [-0.0098, -0.0013, 0.0072]) arms.push(pipe(curve(c, [X + x * 0.7, Y + (y - 0.0108) / 2 - 0.0002, Z + 0.0078], [X + x + 0.002, Y + y, Z + z + 0.0012]), (k) => 0.00026 + 0.0003 * (1 - k) + 0.0011 * Math.exp(-k * 13) + 0.0003 * k ** 8));
    geo.oligo = join([ball(c, 0.0021).translate(-c[0], -c[1], -c[2]).scale(1.15, 0.95, 0.9).translate(...c), ...arms]);
  }
  const gold = ["#c99a45", "#ffe08a"], fat = ["#f2dcba", "#fff0d8"];
  part("axonFast", ...gold, { near: 0.001 }); part("axonSlow", ...gold, { near: 0.001 }); part("axonBrain", ...gold, { near: 0.001 });
  part("wrapFast", ...fat, { near: 0.001 }); part("wrapBrain", ...fat, { near: 0.001 });
  part("schwann", "#4fb0a4", "#a4f0e4", { near: 0.001 }); part("oligo", "#9a74c8", "#d3b4ff", { near: 0.001, core: [X + 0.0005, Y - 0.0108, Z + 0.0085, 0.0011] });

  // The swelling on the back root, where the sensory cells keep their bodies.
  geo.swelling = join([ball([0, 0, 0], 0.0036, [1, 1.55, 0.95]).translate(...GANGLION)]); part("swelling", "#c99a45", "#ffd9a0", { near: 0.001, clear: 0.02, dye: "#ffcf6a" });

  // A drawing pin, point up, under the ball of the right foot.
  { const c = new T.ConeGeometry(0.0009, 0.011, 16), d = new T.CylinderGeometry(0.0055, 0.0055, 0.0012, 28); c.translate(-0.0605, 0.0045, 0.0725); d.translate(-0.0605, -0.0014, 0.0725); geo.pin = join([c, d]); part("pin", "#c9a545", "#fff0b8", { near: 0.002 }); }

  /* ---------- the junction between two cells ---------- */
  const [jx, jy, jz] = JOIN;
  const cup = [[0.0011, 0.016], [0.0011, 0.0125], [0.0013, 0.0105], [0.0024, 0.0088], [0.0042, 0.0072], [0.0055, 0.005], [0.0058, 0.0032], [0.0052, 0.0017], [0.0042, 0.0011], [0.002, 0.0009], [0.00001, 0.0009]].map(([x, y]) => new T.Vector2(x, y));
  const lathe = (pts, n = 48) => { const c = new T.SplineCurve(pts).getPoints(60); const g = new T.LatheGeometry(c, n); g.translate(jx, jy, jz); return g; };
  geo.sender = join([lathe(cup)]);
  const dish = [[0.00001, -0.0009], [0.003, -0.0009], [0.0052, -0.0008], [0.0075, -0.0002], [0.0092, 0.0001], [0.0096, -0.0012], [0.0085, -0.0034], [0.005, -0.0052], [0.0022, -0.0072], [0.0017, -0.0105], [0.0016, -0.015]].map(([x, y]) => new T.Vector2(x, y));
  geo.catcher = join([lathe(dish)]);
  const sites = [];
  for (let i = 0; i < 26; i++) { const a = i * 2.39996, q = 0.0042 * Math.sqrt((i + 0.6) / 26); sites.push([jx + Math.cos(a) * q, jy - 0.00075, jz + Math.sin(a) * q]); }
  geo.locks = join(sites.flatMap(([x, y, z]) => [-1, 1].map((s) => { const g = new T.CapsuleGeometry(0.00016, 0.0005, 4, 10); g.translate(x + s * 0.00021, y, z); return g; })));
  const sacs = [];
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, h = r(), q = (0.0008 + 0.0036 * Math.sqrt(r())) * (h < 0.7 ? 1 : 0.7); sacs.push([jx + Math.cos(a) * q, jy + 0.0021 + 0.0045 * h * h, jz + Math.sin(a) * q]); }
  part("sender", "#d98a72", "#ffc0a2", { near: 0.001, clear: 0.05, dye: "#ff4327" }); part("catcher", "#d08a50", "#ffc890", { near: 0.001 });
  part("locks", "#5cc4b6", "#b4fff2", { near: 0.001 });

  /* ---------- the cord, cut across ---------- */
  const deep = 0.016, at = (a, b, y) => inCord(y, a, b);
  const slab = (ring, y0, y1, holes) => {
    const shape = new T.Shape(ring.map(([a, b]) => new T.Vector2(a, b))); if (holes) shape.holes = holes.map((h) => new T.Path(h.map(([a, b]) => new T.Vector2(a, b))));
    // The edges are rounded a little, as they'd be in something soft.
    const lip = 0.022, thick = 0.00014 / (y1 - y0);
    let g = new T.ExtrudeGeometry(shape, { depth: 1 - 2 * thick, bevelEnabled: true, bevelSegments: 4, bevelSize: lip, bevelOffset: -lip, bevelThickness: thick, curveSegments: 6, steps: 6 });
    g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-5); const p = g.getAttribute("position");
    // Dark in the crease round each one.
    g.setAttribute("aFold", new T.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => { const z = p.getZ(i) + thick; return z > 1 - 1e-4 ? 1 : z > 1 - thick * 1.2 ? 0.5 : 0.8; }), 1));
    for (let i = 0; i < p.count; i++) { const y = y0 + (y1 - y0) * (p.getZ(i) + thick), q = at(p.getX(i), p.getY(i), y); p.setXYZ(i, ...q); }
    g.computeVertexNormals(); return g;
  };
  const side = (ring) => ring.map(([a, b]) => [-a, b]).reverse();
  const smooth = (ring, n = 6) => { const c = new T.CatmullRomCurve3(ring.map(([a, b]) => new T.Vector3(a, b, 0)), true, "centripetal"); return c.getPoints(ring.length * n).slice(0, -1).map((p) => [p.x, p.y]); };
  const OUT = smooth([[0, 0.88], [0.2, 0.99], [0.52, 0.92], [0.82, 0.66], [0.98, 0.25], [0.98, -0.15], [0.86, -0.58], [0.6, -0.86], [0.3, -0.98], [0.07, -0.97], [0.035, -0.5], [-0.035, -0.5], [-0.07, -0.97], [-0.3, -0.98], [-0.6, -0.86], [-0.86, -0.58], [-0.98, -0.15], [-0.98, 0.25], [-0.82, 0.66], [-0.52, 0.92], [-0.2, 0.99]]);
  const wing = [[0, 0.1], [0.12, 0.12], [0.24, 0.3], [0.34, 0.62], [0.47, 0.76], [0.55, 0.66], [0.5, 0.34], [0.47, 0.08], [0.56, -0.16], [0.6, -0.44], [0.5, -0.66], [0.34, -0.66], [0.23, -0.42], [0.14, -0.16], [0, -0.1]];
  const GREY = smooth([...wing, ...wing.slice(1, -1).map(([a, b]) => [-a, b]).reverse()], 4);
  const up = (k) => CUT + 0.00007 * k;
  geo.white = join([slab(OUT, CUT - deep, CUT)]);
  geo.greyCut = join([slab(GREY, CUT - deep, up(1))]);
  const TR = { trDown: [[0.6, 0.3], [0.68, 0.5], [0.82, 0.46], [0.88, 0.2], [0.82, -0.02], [0.66, 0.02]], trTouch: [[0.05, 0.26], [0.18, 0.42], [0.28, 0.72], [0.3, 0.88], [0.18, 0.92], [0.05, 0.82]], trPain: [[0.66, -0.3], [0.86, -0.24], [0.84, -0.46], [0.66, -0.7], [0.52, -0.78], [0.6, -0.56]] };
  for (const [n, ring] of Object.entries(TR)) geo[n] = join([ring, side(ring)].map((q) => slab(smooth(q, 5), CUT - deep, up(1.4))));
  geo.hornFront = join([wing.slice(8, 13), side(wing.slice(8, 13))].map((q) => slab(smooth(q, 4), CUT - deep, up(1.8))));
  geo.hornBack = join([wing.slice(2, 7), side(wing.slice(2, 7))].map((q) => slab(smooth(q, 4), CUT - deep, up(1.8))));
  // The roots on each side, which join into one nerve.
  const y = CUT - 0.0025, rootsOf = (m) => {
    const q = (a, b, dy = 0) => { const p = at(a * m, b, y + dy); return p; }, [px, , pz] = at(m, 0, y), w = Math.abs(px);
    const J = [m * w * 3.4, y - 0.004, pz + 0.0005], G = [m * w * 2.45, y - 0.0022, pz - 0.0024];
    const back = [0, 1, 2].map((i) => pipe(curve(q(0.5, 0.82, -0.001 * i), [m * w * 1.4, y - 0.001 - 0.0007 * i, pz - w * 0.95], G), 0.00042));
    const front = [0, 1, 2].map((i) => pipe(curve(q(0.55, -0.88, -0.001 * i), [m * w * 1.6, y - 0.0012 - 0.0006 * i, pz + w * 0.75], J), 0.00042));
    return { back, front, G, J, nerve: [pipe(curve(G, [m * w * 3, y - 0.0032, pz - 0.0012], J), (k) => 0.0009 + 0.0002 * k), ball(J, 0.00112), pipe(curve(J, [m * w * 4.2, y - 0.005, pz + 0.0012], [m * w * 5.4, y - 0.007, pz + 0.002]), 0.0011)] };
  };
  const [R, L] = [rootsOf(-1), rootsOf(1)];
  geo.rootBack = join([...R.back, ...L.back]); geo.rootFront = join([...R.front, ...L.front]); geo.nerveOut = join([...R.nerve, ...L.nerve]);
  geo.drg = join([R, L].map(({ G }) => { const g = new T.SphereGeometry(0.0016, 26, 18); g.scale(1.5, 0.95, 0.95); g.translate(...G); return g; }));
  part("white", "#e6cfb6", "#fff0dc", { near: 0.001, fine: 7500, sink: CUT }); part("greyCut", "#b87078", "#ffb8bc", { near: 0.001, fine: 3600, sink: CUT });
  part("trDown", "#a83a28", "#ff8a6a", { near: 0.001, dye: "#ff4327", fine: 7500, sink: CUT }); part("trTouch", "#2f5fa0", "#9cc8ff", { near: 0.001, dye: "#3e9bff", fine: 7500, sink: CUT }); part("trPain", "#23825a", "#8ff0c0", { near: 0.001, dye: "#2fd08a", fine: 7500, sink: CUT });
  part("hornFront", "#b87038", "#ffc890", { near: 0.001 }); part("hornBack", "#6a70a8", "#c4c8ff", { near: 0.001 });
  part("rootBack", "#3e78b8", "#a8d0ff", { near: 0.001 }); part("rootFront", "#b8662c", "#ffc08a", { near: 0.001 }); part("nerveOut", ...gold, { near: 0.001 }); part("drg", "#3e78b8", "#a8d0ff", { near: 0.001 });
  // The loop of a stretch reflex, laid on the cut end of the cord: in at the back, across one gap, and out at the front. A side branch goes through a cell in between.
  const on = (a, b) => inCord(CUT + 0.0008, a, b), bow = (list, n = 60) => new T.CatmullRomCurve3(list.map((p) => V(p)), false, "centripetal").getPoints(n).map((p) => p.toArray());
  const cellA = [-0.5, -0.5], cellB = [-0.3, -0.52], mid = [-0.2, -0.02];
  const loop = {
    in: bow([R.J, R.G, on(-0.82, 0.98), on(-0.5, 0.72), on(-0.36, 0.3), on(-0.4, -0.1), on(-0.47, -0.36)]), out: bow([on(...cellA), on(-0.62, -0.8), on(-0.95, -1.05), R.J.map((v, k) => v + [0, 0.0012, 0.0008][k])]),
    side: bow([on(-0.36, 0.3), on(-0.26, 0.14), on(...mid)], 20), on: bow([on(...mid), on(-0.24, -0.24), on(-0.29, -0.38)], 20), rest: bow([on(...cellB), on(-0.45, -0.86), on(-0.9, -1.16), R.J.map((v, k) => v + [0.0002, 0.0006, 0.002][k])]),
    gap: on(-0.485, -0.42), hush: on(-0.295, -0.44), cell: on(...cellA), other: on(...cellB), mid: on(...mid),
  };
  geo.loopIn = join([pipe(loop.in, 0.00016), pipe(loop.side, 0.00012), ball(loop.in.at(-1), 0.0003)]); geo.loopOut = join([pipe(loop.out, 0.00016), ball(loop.cell, 0.00062)]);
  geo.loopMid = join([pipe(loop.on, 0.00012), ball(loop.mid, 0.0004), ball(loop.on.at(-1), 0.00024)]); geo.loopRest = join([pipe(loop.rest, 0.00012), ball(loop.other, 0.0005)]);
  part("loopIn", "#3e78b8", "#a8d0ff", { near: 0.001 }); part("loopOut", "#c8641e", "#ffc08a", { near: 0.001 }); part("loopMid", "#7d5aa8", "#d3b4ff", { near: 0.001 }); part("loopRest", "#7a6a68", "#c8b4ac", { near: 0.001 });
  return { sites, sacs, R, L, X, Y, Z, end, NODE, loop };
}
