import { arrow, at, ball, C, dice, figure, group, inside, line, loop, pipe, polar, range, ring, round, solid, tone, word } from "./kit.mjs";

/* ---------- a child's long bone, cut lengthways ---------- */
const CAP = "M232 128 C206 48 278 10 360 10 C442 10 514 48 488 128 C470 142 250 142 232 128 Z";
const NECK = "M232 152 C250 164 470 164 488 152 C480 226 436 250 432 326 V610 H288 V326 C284 250 240 226 232 152 Z";
const NECK_IN = "M252 172 C290 178 430 178 468 172 C456 226 414 252 408 326 V360 H312 V326 C306 252 264 226 252 172 Z";
const CAP_IN = "M250 118 C234 58 292 28 360 28 C428 28 486 58 470 118 C430 126 290 126 250 118 Z";
const SHAFT = "M312 350 C330 336 390 336 408 350 V610 H312 Z";
const struts = (d, seed, gap = 15) => { const r = dice(seed); return inside(d, range(34).flatMap((i) => range(16).map((k) => { const [x, y] = [226 + k * 17 + (i % 2) * 8 + r() * 5, 14 + i * gap + r() * 5]; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(5 + r() * 2).toFixed(1)}" ry="${(3.6 + r() * 2.2).toFixed(1)}" fill="#a8514a" opacity="0.8"/>`; })).join("")); };
const bone = (on) => {
  const o = (k) => (on === "all" || on.includes(k) ? 1 : 0.42);
  const pale = (k, c) => (on === "all" || on.includes(k) ? c : tone(c, 0.35));
  return [
    group(o("cap"), solid(CAP, C.bone, { edge: 3 }), solid(CAP_IN, C.spongy, { edge: 1 }), struts(CAP_IN, 3)),
    group(Math.max(o("neck"), o("shaft") * 0.999, o("wall")), inside("M200 140 H520 V330 H200 Z", solid(NECK, pale("neck", C.bone), { edge: 3 })), inside("M200 330 H520 V620 H200 Z", solid(NECK, pale("shaft", C.bone), { edge: 3 }))),
    group(o("neck"), solid(NECK_IN, C.spongy, { edge: 1 }), struts(NECK_IN, 9)),
    group(o("shaft"), solid(SHAFT, "#eac75c", { edge: 1.5 })),
    group(on === "all" || on.includes("plate") ? 1 : 0.5, line("M236 140 C290 152 430 152 484 140", tone(C.gristle, -0.3), 24), line("M236 140 C290 152 430 152 484 140", C.gristle, 18)),
    line("M240 78 C250 26 310 2 360 2 C410 2 470 26 480 78", C.gristle, 10, `opacity="${o("cap")}"`),
  ].join("");
};
const bracket = (a, b) => line(`M560 ${a} h22 V${b} h-22`, C.mark, 9);
const SKIN = "M222 96 C212 150 226 220 262 262 C276 290 276 310 276 340 V620 M498 96 C508 150 494 220 458 262 C444 290 444 310 444 340 V620";

const rings = (x, y, k, seed) => {
  const r = dice(seed);
  return at(x, y, [150, 118, 88, 60].map((q, i) => ball(0, 0, q, i % 2 ? C.bone : tone(C.bone, -0.07), { edge: 3 })).join("") + [134, 103, 74].flatMap((q, i) => range(9 - i).map((n) => { const a = (n * 360) / (9 - i) + i * 17 + r() * 6; const [cx, cy] = polar(0, 0, q, a); return range(5).map((m) => line(`M${cx} ${cy} L${polar(cx, cy, 21, a + m * 72 + 20)}`, tone(C.bone, -0.4), 1.8)).join("") + `<ellipse cx="${cx}" cy="${cy}" rx="11" ry="5.500" transform="rotate(${a + 90} ${cx} ${cy})" fill="${tone(C.purple, -0.15)}"/>`; })).join("") + `<circle r="31" fill="${tone(C.bone, -0.45)}"/>` + ball(-10, -8, 12, C.blood) + ball(11, -4, 12, C.dark) + ball(0, 14, 7, C.nerve), `scale(${k})`);
};
const slab = (top) => solid(`M-20 ${top} V620 H740 V${top}`, C.bone, { edge: 3 }) + range(6).map((i) => line(`M-20 ${top + 60 + i * 46} H740`, tone(C.bone, -0.16), 2.5)).join("");
const cyte = (x, y, k, on) => at(x, y, range(10).map((i) => { const a = i * 36 + 8; const [p, q] = [polar(0, 0, 116, a, 64), polar(0, 0, 70, a + 14, 40)]; return line(`M0 0 Q${q} ${p}`, on ? C.purple : tone(C.bone, -0.4), on ? 7 : 4); }).join("") + ball(0, 0, 56, "#fff8e4", { ry: 32, edge: 3 }) + ball(0, 0, 46, on ? C.purple : tone(C.purple, 0.35), { ry: 24 }) + ball(0, 0, 17, tone(C.purple, -0.35), { ry: 11 }), `scale(${k})`);

/* ---------- a joint, cut in half ---------- */
const UPPER = "M276 -20 V96 C270 150 214 170 214 226 C214 262 280 276 360 276 C440 276 506 262 506 226 C506 170 450 150 444 96 V-20 Z";
const LOWER = "M282 620 V486 C276 440 220 420 220 372 C220 340 282 326 360 328 C438 326 500 340 500 372 C500 420 444 440 438 486 V620 Z";
const jointCut = (on) => {
  const o = (k) => (on === k ? 1 : 0.42);
  return [
    group(o("bursa"), solid("M96 -20 C76 60 96 130 142 176 L176 166 C204 120 204 40 196 -20 Z", C.muscle), pipe("M160 160 C116 260 128 380 180 440 C210 470 250 484 286 500", 26, C.band)),
    group(o("fluid"), `<path d="M226 176 C158 240 158 360 230 428 H490 C562 360 562 240 494 176 Z" fill="${C.fluid}"/>`),
    group(0.75, solid(UPPER, C.bone, { edge: 3 }), solid(LOWER, C.bone, { edge: 3 })),
    group(0.85, line("M218 232 C240 268 300 278 360 278 C420 278 480 268 502 232 M224 366 C240 336 300 326 360 328 C420 326 480 336 496 366", C.gristle, 17)),
    group(o("fluid"), pipe("M262 150 C146 226 146 376 268 452 M458 150 C574 226 574 376 452 452", 15, C.lung)),
    group(o("bursa"), ball(166, 300, 26, C.fluid, { ry: 72, edge: 5 })),
  ].join("");
};

/* ---------- a knee bending, to show how far a joint goes ---------- */
const range2 = (to, { helper, band = 118, c = C.green, X = 270 } = {}) => {
  const Y = 420;
  const wedge = (a, b, r) => `M${X} ${Y} L${polar(X, Y, r, -a)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${polar(X, Y, r, -b)} Z`;
  return `<path d="${wedge(0, band, 330)}" fill="${C.mist}" opacity="0.28"/>` + line(`M${X} ${Y} L${polar(X, Y, 330, -band)}`, C.mist, 5, 'stroke-dasharray="3 14"') + `<path d="${wedge(0, to, 250)}" fill="${c}" opacity="0.55"/>` + figure([{ p: [[-60, Y], [X, Y]], w: 96 }, { p: [[X, Y], polar(X, Y, 236, -to)], w: 70 }, { p: [polar(X, Y, 236, -to), polar(X, Y, 300, -to)], w: 52 }], [X, Y, 46]) + ball(X, Y, 13, C.mark) + (helper ? at(...polar(X, Y, 250, -to), figure([{ p: [[170, 66], [70, 40]], w: 54 }, { p: [[66, 30], [22, -30]], w: 24 }, { p: [[60, 44], [6, 8]], w: 24 }, { p: [[70, 56], [14, 42]], w: 22 }], [66, 42, 27], C.lung)) : "") + (to < 40 ? "" : arrow(`M${polar(X, Y, 292, -8)} A292 292 0 0 0 ${polar(X, Y, 292, -Math.min(to, 100) + 22)}`, helper ? C.blood : C.mark, 9));
};

/* ---------- the lower leg, cut across. Its front is at the top ---------- */
const BELLIES = ["M340 100 C392 80 428 124 420 184 C416 236 372 240 352 216 C336 184 320 124 340 100 Z", "M444 104 C500 108 544 152 532 184 C516 228 492 272 460 272 C424 260 440 216 440 184 C444 152 428 120 444 104 Z", "M580 220 C608 248 612 320 596 380 C580 384 540 344 536 316 C536 276 560 228 580 220 Z", "M212 240 C252 272 300 276 308 292 C312 324 292 332 268 324 C236 312 204 268 212 240 Z", "M332 272 C368 268 440 304 448 320 C444 344 380 356 352 352 C324 344 312 288 332 272 Z", "M168 272 C208 344 300 396 412 388 C480 384 524 360 560 424 C524 468 360 472 272 444 C200 420 148 328 168 272 Z", "M148 392 C188 440 256 460 336 472 C352 500 344 540 316 544 C240 536 164 468 148 392 Z", "M364 476 C428 480 500 468 560 440 C548 488 452 548 372 544 C348 532 348 488 364 476 Z"];
const ROOM = { front: "M300 60 L336 236 L460 296 L500 284 L660 40 V-20 H280 Z", outer: "M500 296 L660 60 H720 V540 L518 340 Z", deep: "M164 196 C220 264 280 268 332 256 L458 314 L468 344 C352 388 208 340 164 196 Z", back: "M152 192 C196 352 344 408 472 354 L508 348 L700 536 V660 H-20 V120 Z" };
const legCut = (on) => {
  const o = (k) => (on.includes(k) ? 1 : 0.4);
  const sleeve = "M96 312 a264 244 0 1 0 528 0 a264 244 0 1 0 -528 0 Z";
  return ball(360, 312, 324, C.skin, { ry: 292, edge: 4, o: o("fat") }) + ball(360, 312, 312, C.fat, { ry: 280, edge: 1, o: o("fat") }) + solid(sleeve, tone(C.pale, 0.35), { edge: 0 }) + (on.includes("rooms") ? inside(sleeve, Object.values(ROOM).map((d, i) => `<path d="${d}" fill="${[C.orange, C.green, C.purple, C.dark][i]}" opacity="0.6"/>`).join("")) : "") + (on.includes("tight") ? inside(sleeve, `<path d="${ROOM.front}" fill="${C.blood}" opacity="0.65"/>`) : "") +
    BELLIES.map((d, i) => group(on.includes("tight") ? (i < 2 ? 1 : 0.4) : on.includes("rooms") || on.includes("muscle") ? 1 : 0.45, on.includes("wrap") ? line(d, "#fff", 17) + line(d, C.mark, 11) : "", solid(d, i < 2 && on.includes("tight") ? "#8d3e4a" : C.muscle))).join("") +
    group(o("sleeve"), line("M336 240 L458 300 M508 280 L578 168 M516 340 L598 422 M160 184 C200 340 348 392 468 346", on.includes("sleeve") ? C.mark : C.band, 11), line(sleeve, on.includes("sleeve") ? C.mark : C.band, on.includes("sleeve") ? 17 : 12)) +
    solid("M300 76 C316 144 320 200 340 244 C292 264 208 248 156 168 C192 124 248 88 300 76 Z", C.bone, { edge: 3 }) + ball(490, 316, 34, C.bone, { edge: 3 });
};

const muscleFibre = (y, c, h = 54) => pipe(`M300 ${y} H760`, h, c) + range(11).map((i) => line(`M${330 + i * 40} ${y - h / 2 + 5} V${y + h / 2 - 5}`, tone(c, -0.3), 5, 'opacity="0.5"')).join("");
/** A back, from behind. */
const BACK = "M360 0 C330 0 322 30 322 60 C300 76 220 84 190 116 C166 142 160 190 152 240 L118 420 H168 L214 250 C218 330 246 380 244 430 C238 490 214 530 214 620 H506 C506 530 482 490 476 430 C474 380 502 330 506 250 L552 420 H602 L568 240 C560 190 554 142 530 116 C500 84 420 76 398 60 C398 30 390 0 360 0 Z";
const back = (o = 1) => group(o, line(BACK, tone(C.skin, -0.35), 6), round(`<path d="${BACK}" fill="${C.skin}"/>`, 14));

export { cyte, rings, slab };

export default {
  "found:active-range-of-motion": () => [range2(72), "A leg bending at the knee by itself, part of the way through the joint's full range."],
  "found:passive-range-of-motion": () => [range2(104, { helper: true }), "Someone else's hand bending the same leg further than it went by itself."],
  "found:hypermobility": () => [range2(148, { c: C.orange, X: 390 }), "A joint bending well past the grey area that marks the normal range."],
  "found:contracture": () => [range2(34, { c: C.blood }) + arrow("M560 306 C574 336 580 360 580 382", C.blood, 9) + line("M548 404 H612", C.blood, 13) + pipe("M140 372 C210 330 280 340 350 336", 26, C.band) + line("M216 318 l14 46 M252 312 l12 46 M288 314 l8 46", tone(C.band, -0.4), 6), "A joint held bent by a short, tight band of tissue, so it can't straighten."],
  "msk:synovial-fluid": () => [jointCut("fluid"), "A joint cut in half, with the blue fluid that fills the space inside it picked out."],
  "msk:bursa": () => [jointCut("bursa") + ring(166, 300, 48, C.mark, 98), "A joint with a ring round a small flat sac of fluid between a tendon and the bone."],
  "msk:superficial-fascia": () => [legCut(["fat"]), "A lower leg cut across, with the yellow layer just under the skin picked out."],
  "msk:deep-fascia": () => [legCut(["sleeve"]), "A lower leg cut across, with the tough sleeve beneath the fat picked out in blue. Walls run in from it to the bones."],
  "msk:epimysium": () => [legCut(["wrap", "muscle"]), "A lower leg cut across, with a thin blue sheath drawn round each separate muscle."],
  "msk:fascial-compartment": () => [legCut(["rooms"]), "A lower leg cut across, with its four walled-off spaces each in a colour of its own."],
  "msk:compartment-syndrome": () => [legCut(["tight"]) + arrow("M424 150 L352 118", "#fff", 8) + arrow("M450 160 L540 104", "#fff", 8) + arrow("M432 190 L420 252", "#fff", 8), "A lower leg cut across. One of its spaces is dark red and swollen, with arrows pushing out on its walls."],
  "msk:fascia-lata": () => {
    const thigh = "M206 -20 C186 120 200 300 262 430 C282 480 280 540 280 620 H450 C452 540 462 480 486 420 C530 290 540 120 520 -20 Z";
    const sheath = "M206 -20 C186 120 200 300 262 430 C284 456 350 462 400 458 C440 454 470 446 480 430 C530 290 540 120 520 -20 Z";
    return [solid(thigh, C.muscle, { edge: 4 }) + inside(thigh, [[270, 300], [350, 360], [430, 420]].map(([a, b]) => line(`M${a} -20 C${a + 10} 150 ${b} 300 ${b + 4} 440`, tone(C.muscle, -0.35), 6)).join("")) + solid("M286 440 C300 420 440 420 452 440 C462 480 440 520 370 522 C300 520 276 480 286 440 Z", C.bone, { edge: 3 }) + solid(sheath, tone(C.band, 0.35), { edge: 5, o: 0.72 }) + inside(sheath, range(15).map((i) => line(`M${200 + i * 24} -20 C${200 + i * 24} 160 ${240 + i * 17} 320 ${262 + i * 15} 460`, "#fff", 3, 'opacity="0.55"')).join("") + `<path d="M190 -20 C180 130 196 300 262 440 L306 456 C250 300 236 130 250 -20 Z" fill="${tone(C.band, -0.2)}" opacity="0.75"/>`), "A thigh wrapped all round in a pale see-through sheath, with a thicker band down its outer side."];
  },
  "msk:thoracolumbar-fascia": () => {
    const sheet = "M360 214 C330 270 296 330 270 420 C300 480 330 530 360 566 C390 530 420 480 450 420 C424 330 390 270 360 214 Z";
    return [back(0.75) + solid("M352 236 C290 240 232 224 196 196 C212 290 236 350 272 420 C296 340 326 290 352 236 Z M368 236 C430 240 488 224 524 196 C508 290 484 350 448 420 C424 340 394 290 368 236 Z", C.muscle) + solid(sheet, tone(C.band, 0.4), { edge: 5 }) + inside(sheet, range(12).map((i) => line(`M250 ${230 + i * 32} L470 ${300 + i * 32} M470 ${230 + i * 32} L250 ${300 + i * 32}`, tone(C.band, -0.12), 2.5)).join("")) + line("M360 90 V566", tone(C.skin, -0.3), 5, 'stroke-dasharray="2 16"'), "A back from behind, with a pale diamond of tough tissue across the lower back and a wide red muscle leading up from each side of it."];
  },
  "msk:myofascial-release": () => {
    const hand = (s) => { const p = (x, y) => [360 + s * x, y]; return figure([{ p: [p(34, -40), p(104, 96)], w: 76 }, { p: [p(104, 96), p(150, 170)], w: 70 }, { p: [p(150, 160), p(250, 198)], w: 29 }, { p: [p(150, 180), p(240, 222)], w: 29 }, { p: [p(120, 180), p(92, 226)], w: 27 }], [...p(144, 160), 40], C.lung); };
    const top = (y) => `M-20 ${y} C120 ${y} 170 ${y + 40} 260 ${y + 34} C330 ${y + 26} 390 ${y + 26} 460 ${y + 34} C550 ${y + 40} 600 ${y} 740 ${y}`;
    return [solid(`${top(210)} V620 H-20 Z`, C.skin, { edge: 4 }) + solid(`${top(250)} V620 H-20 Z`, C.fat, { edge: 2 }) + solid(`${top(330)} V620 H-20 Z`, C.band, { edge: 3 }) + solid(`${top(366)} V620 H-20 Z`, C.muscle, { edge: 3 }) + range(5).map((i) => line(`M-20 ${430 + i * 40} C200 ${448 + i * 38} 520 ${448 + i * 38} 740 ${430 + i * 40}`, tone(C.muscle, -0.28), 5, 'opacity="0.6"')).join("") + hand(-1) + hand(1) + arrow("M320 312 H150") + arrow("M400 312 H570"), "Two hands pressing on the skin and slowly stretching the layers beneath it apart."];
  },
  "msk:motor-unit": () => [[90, 210, 330, 450, 540].map((y, i) => (i === 1 || i === 4 ? group(0.4, muscleFibre(y, C.muscle)) : muscleFibre(y, C.muscle))).join("") + pipe("M96 300 C180 300 220 310 270 300 M270 300 C300 270 320 200 350 96 M270 300 C300 310 320 320 350 330 M270 300 C300 340 320 400 350 446", 15, C.nerve) + [[356, 90], [356, 330], [356, 450]].map(([x, y]) => ball(x, y, 19, C.nerve)).join("") + range(7).map((i) => pipe(`M84 300 L${polar(84, 300, 96, 60 + i * 40)}`, 12, C.nerve)).join("") + ball(84, 300, 50, C.nerve) + ball(84, 300, 19, C.purple), "One nerve cell whose fibre splits to reach three of the five muscle fibres shown."],
  "msk:sarcomere": () => {
    const rows = [120, 200, 280, 360, 440];
    return [rows.map((y) => pipe(`M90 ${y} H306`, 13, C.dark) + pipe(`M630 ${y} H414`, 13, C.dark)).join("") + rows.slice(0, 4).map((y) => range(6).flatMap((i) => [-1, 1].map((s) => line(`M${360 + s * (52 + i * 20)} ${y + 40} l${s * 9} -19 M${360 + s * (52 + i * 20)} ${y + 40} l${s * 9} 19`, C.blood, 6))).join("") + pipe(`M196 ${y + 40} H524`, 21, C.blood)).join("") + [90, 630].map((x) => line(`M${x} 84 ${range(9).map((i) => `L${x + (i % 2 ? -13 : 13)} ${104 + i * 44}`).join(" ")}`, C.ink, 15) + line(`M${x} 84 ${range(9).map((i) => `L${x + (i % 2 ? -13 : 13)} ${104 + i * 44}`).join(" ")}`, C.purple, 10)).join("") + arrow("M20 540 H150") + arrow("M700 540 H570") + word(360, 540, "One unit"), "One unit between two zigzag lines. Thin blue filaments reach in from each end and overlap thick red ones in the middle."];
  },
  "msk:type-ii-muscle-fibres": () => {
    const g = dice(4);
    return [range(5).flatMap((r) => range(4).map((k) => { const [x, y] = [82 + k * 74 + (r % 2) * 36, 140 + r * 74]; const fast = [1, 3, 4, 6, 9, 11, 12, 14, 17, 19].includes(r * 4 + k); return solid(loop(range(7).map((i) => polar(x, y, 35 + g() * 5, i * 51.4))), fast ? C.pale : tone(C.muscle, -0.12), { edge: 3, o: fast ? 1 : 0.6 }) + (fast ? line(loop([0, 1, 2, 3, 4, 5].map((i) => polar(x, y, 36, i * 60))), C.mark, 5) : ""); })).join("") + line("M420 60 V480 H700", C.mist, 7) + line("M424 476 C500 470 510 330 560 320 C620 320 640 400 694 412", tone(C.muscle, -0.12), 11) + line("M424 476 C446 470 452 96 478 92 C504 96 512 440 548 470", "#fff", 20) + line("M424 476 C446 470 452 96 478 92 C504 96 512 440 548 470", C.mark, 13) + word(486, 48, "Fast", { begin: true }) + word(604, 280, "Slow") + word(206, 530, "Cut across", { size: 23 }), "Muscle fibres cut across, with the pale ones picked out, beside a graph of their tall, quick twitch in blue and the low, slow twitch of the dark ones in red."];
  },
  "msk:scoliosis": () => [
    back(0.62) + range(15).map((i) => { const y = 78 + i * 31; const f = (t) => 360 + Math.sin(((t - 78) / 434) * Math.PI * 1.7 + 0.1) * 40 * Math.min(1, (t - 40) / 110); const turn = -Math.atan2(f(y + 10) - f(y - 10), 20) * 57.3; const w = 21 + i * 1.5; return at(f(y).toFixed(1), y, solid(`M${-w - 15} -4 L${-w} -10 H${w} L${w + 15} -4 L${w} 10 H${-w} Z`, C.bone, { edge: 2.5 }) + ball(0, 0, 7, tone(C.bone, -0.15), { ry: 10 }), `rotate(${turn.toFixed(1)})`); }).join("") + line("M360 50 V560", C.mark, 5, 'stroke-dasharray="3 14"'),
    "A back from behind, with the spine curving to one side and then the other, away from a straight dotted line.",
  ],
  "msk:trendelenburg-sign": () => [
    at(22, 4, [0, 1].map((i) => { const x = i ? 540 : 176; const t = i ? 13 : 0; const p = (dx, dy) => { const c = Math.cos((t * Math.PI) / 180); const s = Math.sin((t * Math.PI) / 180); return [x - 40 + dx * c - dy * s, 290 + dx * s + dy * c]; }; const [L, R] = [p(0, 0), p(84, 0)]; return figure([{ p: [[x + (i ? -6 : 0), 120], [x, 260]], w: 92 }, { p: [L, R], w: 66 }, { p: [L, [x - 38, 420], [x - 36, 540], [x - 58, 548]], w: 44 }, { p: [R, [R[0] + 10, R[1] + 116], [R[0] + 4, R[1] + 200]], w: 44 }, { p: [[x - 48, 116], [x - 84, 200], [x - 62, 268]], w: 28 }, { p: [[x + 40, 116], [x + 84, 200], [x + 70, 268]], w: 28 }], [x + (i ? -10 : 0), 42, 32]) + line(`M${p(-70, -16)} L${p(154, -16)}`, "#fff", 14) + line(`M${p(-70, -16)} L${p(154, -16)}`, i ? C.blood : C.green, 9); }).join("") + arrow("M694 226 V338", C.blood, 11), "scale(0.93)") + word(186, 572, "Level", { size: 24 }) + word(540, 572, "Drops", { size: 24 }),
    "Two people from behind, each standing on one leg. One has level hips. In the other, the hip on the lifted side has dropped.",
  ],
  "msk:diaphysis": () => [at(0, 18, bone(["shaft", "wall"]) + bracket(330, 594)), "A long bone cut open, with its long hollow shaft picked out."],
  "msk:metaphysis": () => [at(0, 18, bone(["neck"]) + bracket(162, 322)), "A long bone cut open, with the part that widens between the shaft and the end picked out."],
  "msk:epiphysis": () => [at(0, 18, bone(["cap"]) + bracket(6, 130)), "A long bone cut open, with its rounded end picked out."],
  "msk:growth-plate": () => [at(0, 18, bone(["plate"]) + arrow("M610 142 H514")), "A child's long bone cut open, with an arrow to the blue layer of cartilage just below its rounded end."],
  "msk:periosteum": () => [at(0, 18, bone([]) + line(SKIN, tone(C.blood, -0.3), 17) + line(SKIN, C.blood, 12)), "A long bone cut open, with the thin red skin round its outside picked out. It stops short of the joint surface."],
  "msk:compact-bone": () => [at(0, 18, group(0.9, bone([])) + solid("M288 330 H312 V610 H288 Z M408 330 H432 V610 H408 Z", C.bone, { edge: 0, flat: true }) + line("M232 152 C240 226 284 250 288 326 V610 M312 610 V326 C306 252 264 226 252 172 M488 152 C480 226 436 250 432 326 V610 M408 610 V326 C414 252 456 226 468 172 M232 128 C206 48 278 10 360 10 C442 10 514 48 488 128", C.mark, 5) + arrow("M560 460 H450") + arrow("M160 460 H270")), "A long bone cut open, with arrows to the thick, solid outer wall of its shaft."],
  "msk:spongy-bone": () => {
    const r = dice(17);
    const holes = range(8).flatMap((i) => range(9).map((k) => { const [x, y] = [30 + k * 84 + (i % 2) * 40 + r() * 16, 20 + i * 80 + r() * 14]; return solid(loop(range(7).map((n) => polar(+x.toFixed(1), +y.toFixed(1), 27 + r() * 12, n * 51.4, 23 + r() * 9))), "#a8514a", { edge: 5 }); })).join("");
    return [inside("M60 300 a300 270 0 1 0 600 0 a300 270 0 1 0 -600 0 Z", solid("M0 0 H720 V600 H0 Z", C.bone, { edge: 0 }) + holes) + `<ellipse cx="360" cy="300" rx="300" ry="270" stroke="${tone(C.bone, -0.4)}" stroke-width="7"/>`, "A close-up of bone made of a lattice of struts, with red marrow in the spaces."];
  },
  "msk:osteon": () => [rings(360, 300, 1.7, 5), "A tiny cylinder of bone cut across: rings round a central canal, which holds two blood vessels and a nerve."],
  "msk:red-bone-marrow": () => [at(0, 18, bone([]) + solid(NECK_IN, "#b8322b", { edge: 3, o: 0.9 }) + struts(NECK_IN, 9).replaceAll("#a8514a", "#e0685c") + arrow("M590 230 H456")), "A long bone cut open, with the red marrow near its upper end picked out."],
  "msk:yellow-bone-marrow": () => [at(0, 18, bone([]) + solid(SHAFT, "#f0c33c", { edge: 4 }) + arrow("M560 470 H424")), "A long bone cut open, with the yellow marrow that fills the hollow of its shaft picked out."],
  "msk:osteoblast": () => [slab(330) + solid("M-20 300 C120 292 600 292 740 300 V356 C600 348 120 348 -20 356 Z", tone(C.gristle, 0.35), { edge: 2 }) + range(6).map((i) => solid(`M${36 + i * 112} 190 C${36 + i * 112} 170 ${124 + i * 112} 170 ${126 + i * 112} 190 V280 C${124 + i * 112} 300 ${40 + i * 112} 300 ${36 + i * 112} 280 Z`, C.dark) + ball(80 + i * 112, 220, 23, C.purple)).join("") + [80, 304, 528].map((x) => arrow(`M${x + 56} 310 V372`, C.mark, 8)).join("") + group(0.7, cyte(200, 480, 0.6), cyte(520, 500, 0.6)), "A row of blue cells on the surface of a bone, laying down a new pale layer beneath them."],
  "msk:osteoclast": () => [solid("M-20 300 H130 C160 470 270 500 380 500 C490 500 580 460 600 300 H740 V620 H-20 Z", C.bone, { edge: 4 }) + range(5).map((i) => line(`M-20 ${540 + i * 24} H740`, tone(C.bone, -0.16), 2.5)).join("") + solid("M140 296 C130 170 250 96 370 100 C500 104 604 180 590 300 C584 420 510 460 480 440 C470 480 430 490 410 456 C390 494 350 490 336 458 C310 490 270 480 262 442 C200 450 146 400 140 296 Z", C.lung, { edge: 4 }) + [[260, 220], [350, 180], [450, 200], [510, 280], [300, 310], [400, 290], [220, 310]].map(([x, y]) => ball(x, y, 34, C.purple) + `<circle cx="${x - 5}" cy="${y - 5}" r="9" fill="${tone(C.purple, -0.4)}"/>`).join(""), "One large pink cell with many nuclei, sitting in a pit that it has dug in the bone."],
  "msk:osteocyte": () => [slab(-20) + range(4).map((i) => line(`M-20 ${20 + i * 46} H740`, tone(C.bone, -0.16), 2.5)).join("") + group(0.75, cyte(96, 110, 0.8), cyte(630, 130, 0.8), cyte(110, 500, 0.8), cyte(620, 490, 0.8)) + cyte(360, 300, 1.9, true), "A star-shaped cell in a small gap in solid bone, with fine arms reaching out towards its neighbours."],
};
