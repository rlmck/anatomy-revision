// The head cut across at one height, to see its wrappings: bone, dura, arachnoid, fluid, pia, grey and white matter.
// Rind is the grey matter right out to the edge, for the brain by itself: elsewhere it's kept a little in from the bone, which the model's brain touches.
// The outlines of the bone and the brain were taken from the model at that height. The wrappings, which it lacks, are drawn between them, thicker than life.
import * as T from "three";
import { hex, tissue } from "../gfx.js";
import { put, w } from "../stage.js";
import cut from "./wrappings.json";

export const TOP = cut.y;
/** Each lies a hair above the one before, so that where two meet the edge is clean. */
const ORDER = ["bone", "fluid", "grey", "rind", "white", "dura", "web", "pia"];
const LOOK = { bone: ["#b3a488", "#e6d6b6"], dura: ["#9c7b52", "#ffd79a"], web: ["#7d6a98", "#d9c2ff"], fluid: ["#101a34", "#3a63b0"], pia: ["#b4606c", "#ffb0b4"], grey: ["#b8746a", "#ffbcaa"], rind: ["#b8746a", "#ffbcaa"], white: ["#dcc4aa", "#ffe8cc"] };
/** Makes the flat pieces, the first time they're wanted. */
function make() {
  if (w.parts.cutBone) return;
  for (const [n, shapes] of Object.entries(cut.shapes)) {
    const pos = [], ix = [];
    for (const side of [1, -1]) for (const rings of shapes) {
      const R = rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => new T.Vector2(r[i * 2] * 1e-5, r[i * 2 + 1] * 1e-5))), base = pos.length / 3;
      const tri = T.ShapeUtils.triangulateShape(R[0], R.slice(1)); for (const p of R.flat()) pos.push(p.x * side, cut.y + ORDER.indexOf(n) * 0.00002, p.y); for (const t of tri) ix.push(...t.map((i) => i + base));
    }
    const g = new T.BufferGeometry(), N = pos.length / 3; g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Array.from({ length: N }, () => [0, 1, 0]).flat(), 3)); g.setAttribute("aFold", new T.Float32BufferAttribute(new Float32Array(N).fill(1), 1)); g.setIndex(ix);
    const name = "cut" + n[0].toUpperCase() + n.slice(1), [col, rim] = LOOK[n], p = { name, side: 0, now: { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, want: { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, dye: hex(rim), base: { near: 0.004, keep: 1.35 }, near: 0.004, keep: 1.35, half: 0, cut: 9, only: 0 };
    for (const k of ["solid", "glass"]) { const m = (p[k] = new T.Mesh(g, tissue(col, rim, { wet: 0.35, near: 0.004, glass: k === "glass" }))); m.frustumCulled = false; m.visible = false; m.userData.part = name; m.renderOrder = k === "glass" ? 2 : 0; w.scene.add(m); }
    w.parts[name] = p;
  }
}
/** lit: how much each wrapping is lit, by name. */
export function wrapped(lit = {}) {
  make(); w.parts.skull.solid.material.uniforms.uWet.value = 0; // Dry, or its edge flashes white as it goes by.
  put("cutBone cutDura cutWeb cutFluid cutPia cutGrey cutWhite", { s: 1 }); put("cortex", { s: 1, cut: cut.y - 0.0004 }); put("skull", { s: 1, cut: cut.y - 0.0004 });
  for (const [n, [glow, dye]] of Object.entries(lit)) put(n, { glow, dye });
}
/** The brain opened across, or closed again: y is how high the cut is. */
export function opened(y, glow = 0) { make(); put("cortex", { s: 1, cut: y }); put("cerebellum stem", { s: 1 }); put("cutRind", { s: 1, glow, dye: "#ff8a5c" }); put("cutWhite", { s: 1 }); }
