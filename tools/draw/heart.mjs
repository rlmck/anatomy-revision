import { arrow, at, ball, C, dice, figure, group, heart, inside, line, pipe, polar, range, redCell, ring, round, solid, tone, word } from "./kit.mjs";

/* ---------- an ECG ---------- */
/** One beat, starting at x and 0 high, in parts. */
const beat = (x, y, k = 1, h = 1) => {
  const p = (dx, dy) => `${(x + dx * k).toFixed(1)} ${(y - dy * h).toFixed(1)}`;
  return {
    p: `M${p(0, 0)} C${p(8, 0)} ${p(12, 26)} ${p(26, 26)} C${p(40, 26)} ${p(44, 0)} ${p(52, 0)}`,
    pq: `M${p(52, 0)} L${p(74, 0)}`,
    qrs: `M${p(74, 0)} L${p(82, -16)} L${p(98, 190)} L${p(114, -52)} L${p(124, 0)}`,
    st: `M${p(124, 0)} L${p(152, 0)}`,
    t: `M${p(152, 0)} C${p(168, 0)} ${p(174, 54)} ${p(194, 54)} C${p(214, 54)} ${p(218, 0)} ${p(232, 0)}`,
  };
};
const paper = `<rect x="20" y="70" width="680" height="430" rx="24" fill="#fff6f3" stroke="#e8b3a6" stroke-width="3"/>` + range(16).map((i) => line(`M${60 + i * 40} 72 V498`, "#f3cfc6", 1.8)).join("") + range(10).map((i) => line(`M22 ${110 + i * 40} H698`, "#f3cfc6", 1.8)).join("");
const INKY = "#34454f";
const oneBeat = (on) => {
  const b = beat(68, 380, 2.35, 1.35);
  return paper + line("M36 380 H68 M613 380 H686", INKY, 6, 'opacity="0.45"') + Object.entries(b).map(([k, d]) => (k === on ? line(d, C.blood, 14) : line(d, INKY, 6, `opacity="${on ? 0.45 : 1}"`))).join("");
};
const strip = (xs, k = 0.5, { waves = true, c = INKY, w = 5, y = 330 } = {}) => {
  let d = `M36 ${y}`;
  const r = dice(11);
  const wobble = (from, to) => { let s = ""; for (let x = from; x < to; x += 9) s += ` L${x} ${y + (r() - 0.5) * 24}`; return s; };
  let last = 36;
  for (const x of xs) {
    const b = beat(x, y, k, 0.75);
    if (waves) d += ` L${x} ${y} ` + [b.p, b.pq, b.qrs, b.st, b.t].join(" ").replace(/M/g, "L");
    else d += wobble(last + 9, x + 74 * k) + " " + b.qrs.replace("M", "L");
    last = x + (waves ? 232 : 124) * k;
  }
  return line(d + (waves ? ` L684 ${y}` : wobble(last + 9, 684)), c, w);
};

/* ---------- the heart, cut open from the front. Its right side is on the left of the picture ---------- */
const WALL = "M206 176 C170 210 158 270 176 330 C204 420 300 530 412 560 C500 540 566 440 572 330 C574 260 552 200 506 176 C460 150 420 156 390 170 C330 146 260 140 206 176 Z";
const ROOM = {
  ra: "M222 200 C196 224 192 268 206 306 H342 C352 268 352 226 340 196 C300 176 250 178 222 200 Z",
  la: "M392 196 C380 226 382 262 392 292 H532 C546 256 534 214 500 194 C464 180 420 180 392 196 Z",
  rv: "M214 326 H344 C352 380 372 440 396 500 C320 476 238 400 214 326 Z",
  lv: "M400 312 H530 C532 380 500 460 428 508 C408 450 398 380 400 312 Z",
};
// The aorta leaves the middle of the heart and arches over to the left side, which is on the right of the picture.
const VESSELS = pipe("M430 170 C370 130 300 122 170 134", 32, C.dark) + pipe("M232 40 V200", 48, C.dark) + pipe("M412 90 V30 M456 84 V24 M494 96 V34", 17, C.blood) + pipe("M368 210 V146 C368 90 408 70 446 74 C498 78 516 110 512 200", 46, C.blood) + pipe("M440 210 C440 170 446 150 476 142 L596 122", 38, C.dark);
/** The way out of the left ventricle, in front of the wall between the two sides. */
const WAY_OUT = pipe("M428 350 C408 300 370 290 368 200 V146", 40, C.blood);
const chambers = ({ full = {}, wall = 1, o = 1 } = {}) => {
  const room = (k, c) => { const d = ROOM[k]; const v = full[k] ?? 1; return solid(d, tone(c, 0.72), { edge: 3 }) + inside(d, `<rect x="150" y="${{ ra: 180, la: 180, rv: 326, lv: 312 }[k] + (1 - v) * { ra: 130, la: 130, rv: 180, lv: 200 }[k]}" width="420" height="240" fill="${c}" opacity="0.92"/>`) + line(d, tone(c, -0.35), 3); };
  return group(o, VESSELS, solid(WALL, C.flesh, { o: wall }), room("ra", C.dark), room("la", C.blood), room("rv", C.dark), room("lv", C.blood));
};
const flap = (open) => (open ? line("M222 316 L262 356 M338 316 L306 356 M404 302 L440 344 M526 302 L494 344", "#fff8e8", 11) : line("M216 316 L280 338 L342 316 M400 302 L466 326 L530 302", "#fff8e8", 11));
const WIRE = {
  atria: "M232 214 C262 240 300 280 354 306 M232 214 C216 250 226 290 354 306 M232 214 C300 160 420 170 500 220",
  his: "M362 312 L372 350",
  branches: "M372 350 C376 400 392 460 408 520 M372 350 C384 400 402 460 416 520",
  mesh: "M408 520 C330 500 250 430 206 346 M340 484 C340 456 336 440 326 420 M280 444 C284 420 280 402 270 384 M416 520 C490 490 548 410 548 322 M480 480 C476 452 482 430 492 410 M530 410 C520 390 522 370 528 350",
};
const wires = (on) => {
  const w = (k) => (on === k || on === "all" ? line(WIRE[k], "#5d4300", 14) + line(WIRE[k], "#ffd22e", 9) : line(WIRE[k], "#5d4300", 7, 'opacity="0.4"') + line(WIRE[k], "#ffd22e", 4, 'opacity="0.55"'));
  return chambers({ o: 0.55 }) + w("atria") + w("branches") + w("his") + w("mesh") + ball(232, 214, on === "sa" ? 22 : 13, "#ffd22e", { o: on === "sa" || on === "all" ? 1 : 0.6 }) + ball(356, 306, on === "av" ? 24 : 13, "#ffd22e", { o: on === "av" || on === "all" ? 1 : 0.6 });
};

/* ---------- vessels ---------- */
/** A round vessel cut across: how wide the channel is, and how thick the muscle. */
const cut = (x, y, inner, outer) => ball(x, y, outer, C.muscle, { edge: 3 }) + range(18).map((i) => { const [a, b] = [polar(x, y, (inner + outer) / 2 + 4, i * 20 - 7), polar(x, y, (inner + outer) / 2 + 4, i * 20 + 7)]; return line(`M${a} L${b}`, tone(C.muscle, -0.3), 5, 'opacity="0.7"'); }).join("") + ball(x, y, inner + 7, C.pale, { edge: 2 }) + `<circle cx="${x}" cy="${y}" r="${inner}" fill="${tone(C.blood, -0.12)}"/>`;
const tube = (y, half, wall) => solid(`M-20 ${y - half - wall} H740 V${y + half + wall} H-20 Z`, C.muscle) + `<rect x="-20" y="${y - half}" width="760" height="${half * 2}" fill="${tone(C.blood, 0.18)}" stroke="${C.pale}" stroke-width="7"/>`;
const capillary = () => {
  const cell = (x, y, up) => solid(`M${x} ${y} H${x + 176} V${y + 22} C${x + 130} ${y + 22} ${x + 126} ${y + (up ? 40 : 22)} ${x + 88} ${y + (up ? 40 : 22)} C${x + 50} ${y + (up ? 40 : 22)} ${x + 46} ${y + 22} ${x} ${y + 22} Z`, C.flesh, { edge: 2.5 }) + ball(x + 88, y + 18, 27, C.purple, { ry: 10 });
  const body = range(5).map((i) => solid(`M${-60 + i * 178} 30 h170 v130 h-170 Z M${-120 + i * 178} 444 h170 v130 h-170 Z`, tone(C.fat, 0.25), { edge: 2.5, o: 0.75 }) + ball(20 + i * 178, 90, 24, C.purple, { o: 0.55 }) + ball(-36 + i * 178, 512, 24, C.purple, { o: 0.55 })).join("");
  return body + `<rect x="-20" y="208" width="760" height="186" fill="${tone(C.blood, 0.55)}"/>` + range(5).map((i) => cell(-80 + i * 178, 188, true)).join("") + `<g transform="translate(0 602) scale(1 -1)">${range(5).map((i) => cell(-150 + i * 178, 188, true)).join("")}</g>` + [70, 236, 402, 568].map((x, i) => redCell(x, 301, 66, [12, -8, 6, -10][i])).join("");
};
export const lungsAt = (x, y, k) => at(x, y, pipe("M0 -96 V-40 M0 -40 C-8 -20 -30 -14 -44 0 M0 -40 C8 -20 30 -14 44 0", 15, C.air) + solid("M-20 -50 C-60 -110 -120 -40 -126 50 C-128 90 -90 84 -52 70 C-24 60 -16 10 -20 -50 Z M20 -50 C60 -110 120 -40 126 50 C128 90 90 84 60 66 C48 50 40 44 34 30 C20 10 16 -10 20 -50 Z", C.lung, { o: 0.92 }), `scale(${k})`);

const cuff = () => {
  const skin = (d) => line(d, tone(C.skin, -0.35), 6) + round(`<path d="${d}" fill="${C.skin}"/>`);
  return skin("M-20 250 C120 214 250 236 360 262 C460 276 560 288 660 300 C700 306 740 318 740 340 V396 C640 420 520 420 400 424 C260 440 100 450 -20 440 Z") + solid("M120 214 C170 200 270 206 310 222 C322 290 322 380 306 440 C250 456 160 458 112 448 C98 380 100 290 120 214 Z", C.dark) + line("M214 208 C226 290 226 370 210 456", tone(C.dark, -0.35), 4) + pipe("M306 260 C370 240 380 180 420 150", 10, C.mist);
};
const dial = (x, y, r, a) => ball(x, y, r, "#fffdf6", { edge: 5 }) + range(9).map((i) => line(`M${polar(x, y, r * 0.74, 150 + i * 30)} L${polar(x, y, r * 0.88, 150 + i * 30)}`, C.ink, 4)).join("") + line(`M${x} ${y} L${polar(x, y, r * 0.7, a)}`, C.blood, 7) + ball(x, y, 9, C.ink);
/** What each beat pushes out. */
const drop = (x, y, k = 1) => at(x, y, solid("M0 -46 C22 -14 34 4 34 24 C34 44 18 56 0 56 C-18 56 -34 44 -34 24 C-34 4 -22 -14 0 -46 Z", C.blood), `scale(${k})`);

const personLying = () => figure([{ p: [[118, 420], [228, 424]], w: 66 }, { p: [[228, 432], [330, 440]], w: 40 }, { p: [[128, 440], [220, 446]], w: 24 }], [62, 412, 30]);
const personUp = () => figure([{ p: [[540, 180], [540, 310]], w: 74 }, { p: [[524, 310], [520, 520], [546, 526]], w: 34 }, { p: [[558, 310], [562, 520], [588, 526]], w: 34 }, { p: [[514, 168], [492, 250], [500, 320]], w: 26 }, { p: [[566, 168], [600, 210], [566, 130]], w: 26 }], [540, 92, 38]);

export { chambers, cut, flap, WALL, WAY_OUT, wires };

export default {
  "cardio:atrioventricular-node": () => [wires("av") + ring(356, 306, 44), "The heart cut open, with a ring round the relay point low in the wall between the two upper chambers."],
  "cardio:bundle-of-his": () => [wires("his") + ring(367, 332, 40, C.mark, 46), "The heart cut open, with a ring round the short pathway from the relay point into the wall between the lower chambers."],
  "cardio:purkinje-fibres": () => [wires("mesh"), "The heart cut open, with fine yellow fibres spreading up from the tip through the walls of the lower chambers."],
  "cardio:pericardium": () => [solid("M200 150 C140 200 128 290 152 356 C190 460 300 580 414 600 C520 580 602 460 606 330 C606 240 580 176 520 148 C460 120 260 116 200 150 Z", C.sheath, { edge: 5 }) + solid("M212 164 C158 208 148 286 168 346 C202 440 304 560 412 580 C508 560 586 450 590 330 C590 250 566 190 514 162 C460 136 266 132 212 164 Z", tone(C.fluid, 0.35), { edge: 4 }) + chambers() + arrow("M80 470 C120 470 160 450 196 420"), "The heart inside a double-layered blue bag, with a thin space for fluid between the layers."],
  "cardio:diastole": () => [chambers() + flap(true) + arrow("M280 250 V420", "#fff", 12) + arrow("M280 250 V420", C.dark, 10) + arrow("M464 240 V410", C.blood, 10), "The heart cut open, with the valves between its chambers open and blood flowing down into the lower ones."],
  "cardio:preload": () => [chambers() + flap(true) + arrow("M300 420 L236 420", C.mark, 10) + arrow("M470 400 L534 400", C.mark, 10) + arrow("M424 440 L420 530", C.mark, 10), "The heart cut open, with its lower chambers full of blood and arrows showing their walls being stretched outwards."],
  "cardio:afterload": () => [chambers({ full: { lv: 0.8, rv: 0.8 } }) + flap(false) + WAY_OUT + arrow("M462 440 C446 380 396 330 376 262", C.blood, 14) + line("M340 212 H398", C.ink, 13) + arrow("M368 96 V176", C.mark, 11), "The heart cut open. A red arrow pushes up out of the left lower chamber, against a blue arrow pressing back from the artery."],
  "cardio:stroke-volume": () => [at(-70, 0, chambers({ full: { lv: 0.35, rv: 0.35 } }) + flap(false) + WAY_OUT + arrow("M462 480 C446 380 372 330 368 170", C.blood, 14)) + arrow("M424 50 C560 44 626 170 626 300", C.blood, 11) + drop(626, 420, 1.7) + word(626, 556, "One beat", { size: 25 }), "The heart squeezing, and one large drop beside it for the blood that a single beat pushes out."],
  "cardio:cardiac-output": () => [heart(150, 230, 3.2) + word(150, 400, "Beats a minute", { size: 24 }) + line("M276 210 l40 40 M316 210 l-40 40", C.mist, 12) + drop(400, 226, 1.6) + word(400, 400, "Each beat", { size: 24 }) + line("M488 216 h40 M488 244 h40", C.mist, 12) + range(5).map((i) => drop(590 + (i % 2) * 62, 120 + i * 48, 0.85)).join("") + word(620, 400, "Each minute", { size: 24 }), "A heart times one drop of blood equals many drops: beats a minute, times the blood in each beat, gives the blood pumped each minute."],
  "cardio:heart-rate": () => [heart(230, 260, 5) + line("M60 220 q-24 40 0 80 M30 196 q-36 64 0 128 M400 220 q24 40 0 80 M430 196 q36 64 0 128", C.blood, 9) + ball(576, 260, 96, "#fffdf6", { edge: 7 }) + solid("M560 128 h32 v30 h-32 Z", C.mist) + range(12).map((i) => line(`M${polar(576, 260, 72, i * 30)} L${polar(576, 260, 82, i * 30)}`, C.ink, 5)).join("") + `<path d="M576 260 V190 A70 70 0 1 1 575 190 Z" fill="${C.blood}" opacity="0.28"/>` + line("M576 260 V200", C.blood, 8) + word(576, 420, "1 minute"), "A beating heart beside a stopwatch showing one minute."],
  "cardio:blood-pressure": () => [cuff() + dial(486, 128, 100, 262) + pipe("M350 348 H700", 58, C.blood, { cap: "butt" }) + [430, 530, 630].map((x) => arrow(`M${x} 344 V300`, "#fff", 9) + arrow(`M${x} 352 V396`, "#fff", 9)).join(""), "An arm lying flat with a blue cuff round it, joined by a tube to a dial. In the forearm, arrows push outwards on the walls of an artery."],
  "cardio:electrocardiogram": () => [paper + strip([54, 256, 458], 0.82, { w: 7 }), "A heart trace on squared paper: three even beats, each with a small bump, a tall spike and a rounded bump."],
  "cardio:p-wave": () => [oneBeat("p"), "One beat of a heart trace, with the first small bump picked out in red."],
  "cardio:qrs-complex": () => [oneBeat("qrs"), "One beat of a heart trace, with the tall narrow spike picked out in red."],
  "cardio:t-wave": () => [oneBeat("t"), "One beat of a heart trace, with the rounded bump after the spike picked out in red."],
  "cardio:atrial-fibrillation": () => [paper + strip([40, 150, 218, 372, 452, 590], 0.55, { waves: false, w: 6, y: 350 }), "A heart trace with spikes at uneven distances, and a shaky line between them in place of the small bumps."],
  "cardio:tachycardia": () => [paper + strip(range(7).map((i) => 44 + i * 91), 0.38, { w: 6, y: 350 }), "A heart trace with seven even beats packed closely together."],
  "cardio:bradycardia": () => [paper + strip([90, 440], 0.55, { w: 6, y: 350 }), "A heart trace with only two even beats and a long flat line between them."],
  "cardio:postural-hypotension": () => {
    return [`<g transform="translate(6 0)">${line("M30 470 H350", C.mist, 16)}` + personLying() + "</g>" + personUp() + arrow("M330 300 C360 190 400 150 456 130", C.mist, 9) + arrow("M664 160 V420", C.blood, 16) + word(610, 480, "Pressure drops", { size: 24 }), "Someone lying down, then standing up, with a red arrow pointing down beside them as their blood pressure drops."];
  },
  "cardio:pulmonary-circulation": () => [pipe("M168 170 C90 180 70 300 120 370 C170 430 300 440 400 416", 22, C.blood) + pipe("M552 170 C640 180 660 300 600 370 C560 416 480 424 416 416", 22, C.blood) + lungsAt(360, 140, 1.5) + at(170, 290, group(1, `<g transform="scale(0.52)">${chambers()}</g>`)) + pipe("M372 300 C366 262 330 250 280 226 M372 300 C378 262 410 250 456 226", 22, C.dark) + pipe("M332 480 C340 430 372 410 372 360 V300", 24, C.dark) + arrow("M352 412 C368 392 372 372 372 326", C.dark, 10) + arrow("M84 270 C84 310 98 344 124 372", C.blood, 10) + arrow("M640 270 C640 310 628 340 602 368", C.blood, 10), "A loop between the heart and lungs. Blue blood leaves the heart's right side for both lungs, and red blood comes back from both to its left side."],
  "cardio:capillary": () => [capillary(), "A tiny blood vessel cut lengthways. Its walls are one flat cell thick, and red blood cells pass through in single file."],
  "cardio:arteriole": () => [
    pipe("M-20 300 H250", 118, C.blood) + range(7).map((i) => line(`M${20 + i * 34} 244 C${34 + i * 34} 280 ${34 + i * 34} 320 ${20 + i * 34} 356`, tone(C.muscle, -0.35), 11)).join("") + pipe("M250 300 C330 300 340 180 430 150 C540 120 580 90 740 100 M250 300 C340 296 380 250 480 246 C580 244 620 200 740 210 M250 300 C360 300 420 330 520 316 C600 308 640 330 740 320 M250 300 C340 310 370 380 460 400 C560 420 620 420 740 430 M250 300 C320 310 330 430 420 480 C520 520 620 520 740 530 M480 246 C500 280 500 300 520 316 M430 150 C450 190 460 220 480 246 M460 400 C480 370 500 340 520 316", 23, tone(C.blood, 0.25)),
    "A small vessel with bands of muscle round it, splitting into a net of much finer ones.",
  ],
  "cardio:vasoconstriction": () => [cut(150, 300, 82, 128) + arrow("M300 300 H372") + cut(536, 300, 34, 116) + [0, 90, 180, 270].map((a) => arrow(`M${polar(536, 300, 176, a + 45)} L${polar(536, 300, 134, a + 45)}`, C.mark, 10)).join(""), "A blood vessel cut across, before and after. The muscle in its wall squeezes in and the channel gets much smaller."],
  "cardio:vasodilation": () => [cut(140, 300, 38, 104) + arrow("M266 300 H338") + cut(526, 300, 124, 150) + [0, 90, 180, 270].map((a) => arrow(`M${polar(526, 300, 58, a + 45)} L${polar(526, 300, 104, a + 45)}`, "#fff", 9)).join(""), "A blood vessel cut across, before and after. The muscle in its wall relaxes and the channel gets much wider."],
};
