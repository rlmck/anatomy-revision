import { arrow, ball, C, line, pipe, polar, solid, word } from "./kit.mjs";

/** Pale, so that a colour laid over it comes out true. */
const PALE = "#f2ecdf";

/** The top of a right thigh bone from the front, with its neck at some angle to its shaft. */
const neck = (x, deg) => {
  const y = 262;
  const out = (r, by = 0) => polar(x, y, r, 90 - deg + by);
  const [hx, hy] = out(104);
  const arc = `M${x} ${y + 62} A62 62 0 0 0 ${out(62)}`;
  const bone =
    pipe(`M${x} 640 V${y}`, 54, PALE) +
    solid(`M${x - 27} ${y + 90} C${x - 34} ${y + 40} ${x - 52} ${y + 14} ${x - 44} ${y - 34} C${x - 36} ${y - 58} ${x - 10} ${y - 52} ${x} ${y - 34} L${out(74, -17)} L${out(78, 17)} L${x + 27} ${y + 70} Z`, PALE) +
    ball(hx, hy, 46, PALE, { edge: 3 });
  const lines =
    line(`M${x} 560 V${y} L${out(136)}`, "#fff", 11) +
    line(`M${x} 560 V${y} L${out(136)}`, C.mark, 6) +
    line(arc, "#fff", 15) +
    line(arc, C.ink, 9);
  return { all: bone + lines, bone, lines };
};
/** A right thigh bone from straight above, with the front at the bottom: the knuckles of the knee, and the neck and head over them. */
const twist = (x, deg) => {
  const y = 270;
  const [hx, hy] = polar(x - 30, y, 104, deg);
  const [ax, ay] = polar(x - 30, y, 158, deg);
  const [bx, by] = polar(x - 30, y, -40, deg);
  const knuckles = `M${x - 86} ${y - 76} C${x - 116} ${y - 40} ${x - 104} ${y + 40} ${x - 74} ${y + 58} C${x - 44} ${y + 70} ${x - 26} ${y + 46} ${x} ${y + 46} C${x + 26} ${y + 46} ${x + 44} ${y + 66} ${x + 74} ${y + 52} C${x + 104} ${y + 36} ${x + 116} ${y - 40} ${x + 86} ${y - 76} C${x + 58} ${y - 98} ${x + 30} ${y - 70} ${x + 18} ${y - 28} C${x + 8} ${y - 14} ${x - 8} ${y - 14} ${x - 18} ${y - 28} C${x - 30} ${y - 70} ${x - 58} ${y - 98} ${x - 86} ${y - 76} Z`;
  const knee = solid(knuckles, C.grey, { edge: 3, o: 0.75 }) + line(`M${x - 112} ${y} H${x + 112}`, "#fff", 9) + line(`M${x - 112} ${y} H${x + 112}`, C.mark, 5, 'stroke-dasharray="2 12"');
  const bone =
    pipe(`M${x - 30} ${y} L${hx} ${hy}`, 44, PALE) +
    ball(x - 36, y, 38, PALE, { ry: 34, turn: deg, edge: 3 }) +
    ball(hx, hy, 41, PALE, { edge: 3 });
  const lines = line(`M${bx} ${by} L${ax} ${ay}`, "#fff", 10) + line(`M${bx} ${by} L${ax} ${ay}`, C.mark, 5.5);
  return { all: knee + bone + lines, bone, lines };
};

/** Three side by side, each of which its page can colour: `parts` is what takes the colour, and `clear` what's drawn over it. */
const three = (list, more, says) => [list.map((x) => x.all).join("") + more, says, { parts: list.map((x) => x.bone), clear: list.map((x) => x.lines).join("") }];

/** Pictures for the joint pages, for ideas the 3D body has only one example of. */
export default {
  "joint-hip-angle": () => three([neck(104, 104), neck(336, 126), neck(560, 146)], "", "Three thigh bones from the front. The necks leave the shafts at a small, a middling and a wide angle."),
  "joint-hip-twist": () => three([twist(122, -10), twist(360, 15), twist(598, 34)], word(360, 442, "Front", { size: 24 }) + arrow("M360 470 V540"), "Three thigh bones from above. Against a line across the knee, the neck and head point a little backwards, a little forwards, and well forwards."),
};
