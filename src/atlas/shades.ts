import { boneOf, partsOf } from "./anatomy";
import { PARTS } from "./parts";
import { landmarkById } from "./structures";
import type { Paint, Shape } from "./viewer";

/** Green for the right part and red for the wrong one, over all of each. */
const COLOURS = ["--shade-right", "--shade-wrong"];

/** How far a place on a bone reaches, in metres, if the atlas doesn't mark it out. */
const REACH: Record<string, number> = { "msk:acetabulum": 0.027, "msk:ischial-tuberosity": 0.022, "msk:asis": 0.015 };

/** What a name covers: whole structures, or a stretch of one bone. */
export const structuresOf = (id: string) => (landmarkById.has(id) ? [] : [id, ...partsOf(id).map((p) => p.id)]);

/** The shapes that mark out a place on a bone. The bone's other parts come too, with no colour, because they say where it stops. */
function outline(id: string, part: number): Omit<Shape, "other">[] {
  const own = (PARTS[boneOf(id)!.id] ?? []).filter((p) => p.shapes);
  const mine = own.find((p) => p.opens === id)?.shapes;
  // A small feature stops at its own edge or at another one, so the wide areas round it aren't needed. There's only room for so many shapes.
  const small = mine?.every((s) => s.over);
  if (mine) return own.flatMap((p) => p.shapes!.filter((s) => !small || s.over).map((s) => ({ ...s, part: p.opens === id ? part : COLOURS.length })));
  return [{ part, a: landmarkById.get(id)!.at, r: REACH[id] ?? 0.018, over: true }];
}

/** A hint: the part asked about in amber, or the same with no colour, which fades it out again. */
export function shadeHint(id: string): { lit: Paint; out: Paint } {
  const paint = shadeAnswer(id);
  return { lit: { ...paint, colours: ["--shade-hint", null, null] }, out: { ...paint, colours: [null, null, null] } };
}

/** Once a question about the body is answered: the right part in green and, after a wrong answer, the one chosen in red. */
export function shadeAnswer(right: string, wrong?: string): Paint {
  const whole = [right, wrong].map((id) => new Set(id ? structuresOf(id) : []));
  const [a, b] = [right, wrong].map((id) => (id && landmarkById.has(id) ? id : null));
  const bones = [a, b].map((id) => (id ? boneOf(id)!.id : null));
  const apart = bones[0] !== bones[1];
  const shapes: Shape[] = [...(a ? outline(a, 0) : []), ...(b ? outline(b, 1).map((s) => ({ ...s, other: !!a && apart })) : [])]
    // On one bone, where the two are said twice, the one with a colour comes first and so wins.
    .sort((x, y) => Number(x.part === COLOURS.length) - Number(y.part === COLOURS.length));
  // Two places on one bone each bring the other along without its colour, which would hide it.
  const coloured = shapes.filter((s) => s.part < COLOURS.length);
  const same = (x: Shape, y: Shape) => x.r === y.r && !!x.other === !!y.other && x.a.every((v, i) => v === y.a[i]);
  const rest = shapes.filter((s, i) => s.part === COLOURS.length && !coloured.some((c) => same(c, s)) && shapes.findIndex((x) => same(x, s) && x.part === s.part) === i);
  return {
    colours: [...COLOURS, null],
    of: (id) => (whole[0]!.has(id) ? 0 : id === bones[0] ? "shapes" : whole[1]!.has(id) ? 1 : id === bones[1] ? (a && apart ? "others" : "shapes") : null),
    shapes: [...coloured, ...rest],
  };
}
