// What every drawing is made of. A drawing is 720 by 600 on a clear ground, so it has to read on pale and dark pages alike:
// everything is a filled shape in a middle tone, and words sit on a pill of their own.
export const C = {
  blood: "#cf4530", dark: "#4a86c9", muscle: "#c4503c", flesh: "#e29b8c", pale: "#f2c9bb", skin: "#e8b795", nerve: "#e6b92f", sheath: "#9cc3d8",
  bone: "#e6d6ae", spongy: "#d9bf86", gristle: "#7fbbd6", fat: "#f0d98f", band: "#d9c48d", brain: "#dba495", grey: "#b88f80", white: "#f4ead0",
  lung: "#dd9196", air: "#cfe6f2", fluid: "#6fb4de", mark: "#1766c2", green: "#2f9474", purple: "#8a63b8", orange: "#ef8a2b", ink: "#15242e", mist: "#8fa2ad",
};
const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
/** Towards white above 0, towards black below. */
export const tone = (hex, by) => "#" + [0, 1, 2].map((i) => Math.round(by > 0 ? part(hex, i) + (255 - part(hex, i)) * by : part(hex, i) * (1 + by)).toString(16).padStart(2, "0")).join("");

let defs = [];
let n = 0;
export const start = () => ((defs = []), (n = 0));
export const finish = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="600" viewBox="0 0 720 600" stroke-linecap="round" stroke-linejoin="round" fill="none"><defs>${defs.join("")}</defs>${body}</svg>`;
export const define = (make) => {
  const id = `d${n++}`;
  defs.push(make(id));
  return id;
};
/** Light from the upper left, as on the 3D body. */
const lit = (c) => define((id) => `<linearGradient id="${id}" x1="0.1" y1="0" x2="0.75" y2="1"><stop offset="0" stop-color="${tone(c, 0.3)}"/><stop offset="0.45" stop-color="${c}"/><stop offset="1" stop-color="${tone(c, -0.2)}"/></linearGradient>`);
export const clip = (d) => define((id) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`);
export const inside = (d, body) => `<g clip-path="url(#${clip(d)})">${body}</g>`;

/** A solid shape. */
export const solid = (d, c, { edge = 2.5, o = 1, flat } = {}) => `<path d="${d}" fill="${flat ? c : `url(#${lit(c)})`}" stroke="${tone(c, -0.32)}" stroke-width="${edge}" opacity="${o}"/>`;
export const ball = (x, y, r, c, { edge = 2, ry = r, turn = 0, o = 1 } = {}) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" ${turn ? `transform="rotate(${turn} ${x} ${y})"` : ""} fill="url(#${lit(c)})" stroke="${tone(c, -0.32)}" stroke-width="${edge}" opacity="${o}"/>`;
/** A rounded pipe: a vessel, a nerve or a tendon. */
export const pipe = (d, w, c, { dash = "", cap = "round", o = 1 } = {}) => {
  const s = (width, colour, more = "") => `<path d="${d}" stroke="${colour}" stroke-width="${width}" stroke-linecap="${cap}" ${dash ? `pathLength="100" stroke-dasharray="${dash}"` : ""} ${more}/>`;
  return `<g opacity="${o}">${s(w, tone(c, -0.32))}${s(Math.max(1, w - 4), c)}${w > 9 ? s(w * 0.26, tone(c, 0.45), `transform="translate(${-w * 0.13} ${-w * 0.16})" opacity="0.75"`) : ""}</g>`;
};
export const line = (d, c, w = 4, more = "") => `<path d="${d}" stroke="${c}" stroke-width="${w}" ${more}/>`;
export const group = (o, ...body) => `<g opacity="${o}">${body.join("")}</g>`;
export const at = (x, y, body, more = "") => `<g transform="translate(${x} ${y}) ${more}">${body}</g>`;
/** Full strength when it's what the card is about, and faded back when it isn't. */
export const show = (yes, ...body) => group(yes ? 1 : 0.34, ...body);

/** An arrow with a pale rim, so it stands out from whatever is under it. */
export const arrow = (d, c = C.mark, w = 9) => {
  const head = (col, k) => define((id) => `<marker id="${id}" viewBox="-6 -6 12 12" markerWidth="${k}" markerHeight="${k}" markerUnits="userSpaceOnUse" orient="auto"><path d="M-3 -4.600 L4.600 0 L-3 4.600 Z" fill="${col}" stroke="${col}" stroke-width="1.4" stroke-linejoin="round"/></marker>`);
  return `<path d="${d}" stroke="#fff" stroke-width="${w + 6}" marker-end="url(#${head("#fff", w * 4.3)})" opacity="0.9"/><path d="${d}" stroke="${c}" stroke-width="${w}" marker-end="url(#${head(c, w * 3.6)})"/>`;
};
/** A ring round a small thing that matters. */
export const ring = (x, y, r, c = C.mark, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" stroke="#fff" stroke-width="10" opacity="0.9"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" stroke="${c}" stroke-width="5.5"/>`;
/** A word on a pill. */
export const word = (x, y, text, { c = C.ink, size = 25, fill = "#fff", end, begin } = {}) => {
  const w = [...text].reduce((s, ch) => s + (/[iljtfr.,'’ ]/.test(ch) ? 0.33 : /[mwMW%]/.test(ch) ? 0.86 : /[A-Z0-9]/.test(ch) ? 0.64 : 0.54), 0) * size + size * 1.05;
  const left = end ? x - w : begin ? x : x - w / 2;
  return `<rect x="${left}" y="${y - size * 0.82}" width="${w}" height="${size * 1.64}" rx="${size * 0.82}" fill="${fill}" stroke="${C.ink}" stroke-opacity="0.16" stroke-width="1.5"/><text x="${left + w / 2}" y="${y + size * 0.35}" text-anchor="middle" font-family="Atkinson Hyperlegible Next" font-weight="650" font-size="${size}" fill="${c}">${text}</text>`;
};
/** Always the same scatter for the same seed, so a picture that hasn't changed isn't saved again. */
export const dice = (seed) => () => ((seed = (seed * 16807 + 11) % 2147483647) / 2147483647);
export const range = (k) => Array.from({ length: k }, (_, i) => i);
export const polar = (x, y, r, deg, ry = r) => [+(x + r * Math.cos((deg * Math.PI) / 180)).toFixed(1), +(y + ry * Math.sin((deg * Math.PI) / 180)).toFixed(1)];
/** A smooth closed outline through some points. */
export const loop = (pts) => {
  const p = (i) => pts[(i + pts.length) % pts.length];
  return `M${p(0)} ` + pts.map((_, i) => { const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (d[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (d[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1]}`; }).join(" ") + " Z";
};
export const redCell = (x, y, r = 20, turn = 0, c = C.blood) => ball(x, y, r, c, { ry: r * 0.72, turn }) + `<ellipse cx="${x}" cy="${y}" rx="${r * 0.45}" ry="${r * 0.27}" transform="rotate(${turn} ${x} ${y})" fill="${tone(c, -0.18)}" opacity="0.7"/>`;
/** Lights a flat shape as if it bulged, as skin does over a limb. */
export const round = (body, by = 11) => `<g filter="url(#${define((id) => `<filter id="${id}" x="-0.2" y="-0.2" width="1.4" height="1.4" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${by}" result="b"/><feDiffuseLighting in="b" surfaceScale="${by * 0.8}" diffuseConstant="1.18" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in"/></filter>`)})">${body}</g>`;
/** A person made of thick rounded limbs, all one colour with a single outline. Each limb is a list of points. */
export const figure = (limbs, [hx, hy, hr = 34], c = C.skin, w = 40) => {
  const all = limbs.map((l) => ({ d: `M${l.p.join(" L")}`, w: l.w ?? w }));
  const pass = (more, col) => all.map((l) => `<path d="${l.d}" stroke="${col}" stroke-width="${l.w + more}"/>`).join("") + `<circle cx="${hx}" cy="${hy}" r="${hr + more / 2}" fill="${col}"/>`;
  return pass(6, tone(c, -0.35)) + round(pass(0, c));
};
export const heart = (x, y, k = 1, c = C.blood) => at(x, y, solid("M0 34 C-30 14 -38 -6 -28 -22 C-18 -34 -4 -30 2 -18 C10 -34 30 -30 34 -14 C38 6 22 22 0 34 Z", c), `scale(${k})`);
