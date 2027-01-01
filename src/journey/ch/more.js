// Parts only this chapter needs, from the same 3D body: the jaw's nerve, the muscles of the jaw and face, the heart and lungs, and the hippocampus without the fornix.
// And the top of the brain as parts of its own, so that it can be lifted off.
import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { hex, tissue } from "../gfx.js";
import { w } from "../stage.js";
import file from "./more.json";

const NONE = { s: 0, g: 0, glow: 0, busy: 0, pull: 0, map: 0 }, meat = { wet: 0.6, clear: 0.05 };
const LOOK = { hippo: ["#c08a5a", "#ffd79a"], fornix: ["#c9a98a", "#ffe2c4"], jawNerve: ["#d8a546", "#ffd98a", { nerve: 0.5, near: 0.003 }], chew: ["#a8382f", "#ff8a6a", meat], brow: ["#a8382f", "#ff8a6a", meat], smile: ["#a8382f", "#ff8a6a", meat], lungs: ["#8a6f86", "#d9b6cc", { clear: 0.02 }], heart: ["#a8382f", "#ff9a86", { clear: 0.03 }] };
const add = (name, g, look, rim, o = {}) => {
  const near = o.near ?? 0.004, p = { name, side: 0, now: { ...NONE }, want: { ...NONE }, dye: hex(rim), base: { near, keep: 1.35 }, near, keep: 1.35, half: 0, cut: 9, above: 0, only: 0 };
  for (const k of ["solid", "glass"]) { const m = (p[k] = new T.Mesh(g, tissue(look, rim, { ...o, near, glass: k === "glass" }))); m.frustumCulled = false; m.visible = false; m.userData.part = name; m.renderOrder = k === "glass" ? 2 : 0; w.scene.add(m); }
  w.parts[name] = p;
};
export const LID = ["frontal", "parietal", "motor", "sensory", "deep", "occipital"].map((n) => "lid-" + n);
/** Makes them, the first time they're wanted. */
export function more() {
  if (w.parts.hippo) return;
  const b = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0)); let at = 0;
  for (const p of file.parts) {
    const raw = new Uint8Array(p.v * 12), idx = new Uint32Array(p.i); MeshoptDecoder.decodeVertexBuffer(raw, p.v, 12, b.subarray(at, (at += p.bytes[0]))); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), p.i, 4, b.subarray(at, (at += p.bytes[1])));
    const u = new Uint16Array(raw.buffer), s = new Int8Array(raw.buffer), pos = new Float32Array(p.v * 3), nor = new Float32Array(p.v * 3); for (let i = 0; i < p.v; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + (u[i * 6 + k] / 65535) * p.size; nor[i * 3 + k] = s[i * 12 + 8 + k] / 127; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("aFold", new T.BufferAttribute(new Float32Array(p.v).fill(1), 1)); g.setIndex(new T.BufferAttribute(idx, 1)); add(p.name, g, ...LOOK[p.name]);
  }
  // The left temporal lobe again, without a loose scrap the model has at its stalk. Its top, which lies in the dark of the groove, is as light as the rest, for when the groove is opened.
  { const g = w.parts.temporal.solid.geometry.clone(), f = g.getAttribute("aFold"), p = g.getAttribute("position"), ix = g.index.array, keep = []; for (let i = 0; i < f.count; i++) f.setX(i, Math.max(f.getX(i), 0.75)); for (let i = 0; i < ix.length; i += 3) if (p.getX(ix[i]) > 0 && !(p.getX(ix[i]) < 0.038 && p.getY(ix[i]) > 1.609 && p.getZ(ix[i]) > 0.003)) keep.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(keep); add("top", g, "#e8a99b", "#ffbcaa", { near: 0.006, inside: "#d8bfa6", split: true }); }
  for (const n of LID) add(n, w.parts[n.slice(4)].solid.geometry, "#e8a99b", "#ffbcaa", { near: 0.006, inside: "#d8bfa6", split: true });
}
