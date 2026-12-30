import { arrow, at, ball, C, group, heart, inside, line, pipe, polar, range, ring, solid, tone, word } from "./kit.mjs";

/* ---------- the spinal cord, cut across, with its back uppermost ---------- */
const WHITE = "M0 -116 C-16 -132 -60 -136 -104 -120 C-168 -96 -188 -40 -180 12 C-172 76 -116 124 -28 128 C-12 128 -6 116 -6 100 V44 H6 V100 C6 116 12 128 28 128 C116 124 172 76 180 12 C188 -40 168 -96 104 -120 C60 -136 16 -132 0 -116 Z";
const GREY = "M0 -16 C-28 -16 -44 -40 -66 -90 C-78 -108 -102 -100 -98 -76 C-92 -40 -84 -16 -96 12 C-116 48 -104 86 -72 86 C-40 86 -32 44 -16 20 C-8 12 8 12 16 20 C32 44 40 86 72 86 C104 86 116 48 96 12 C84 -16 92 -40 98 -76 C102 -100 78 -108 66 -90 C44 -40 28 -16 0 -16 Z";
const HORN = { back: "M34 -36 C48 -54 56 -70 66 -90 C78 -108 102 -100 98 -76 C94 -50 88 -32 88 -12 H30 Z", front: "M22 26 C36 44 40 86 72 86 C104 86 116 48 96 12 L88 4 H26 Z" };
const both = (d) => solid(d, C.green, { edge: 2 }) + `<g transform="scale(-1 1)">${solid(d, C.green, { edge: 2 })}</g>`;
/** Where each pathway runs, on the right of the picture. */
const TRACT = {
  columns: "M4 -112 C20 -126 42 -128 62 -122 L64 -96 C50 -62 36 -36 22 -24 H4 Z",
  corticospinal: "M106 -66 C130 -84 156 -66 158 -30 C160 4 134 20 112 2 C96 -16 98 -46 106 -66 Z",
  spinothalamic: "M112 56 C124 40 148 34 162 44 C152 76 130 98 106 108 C104 92 106 70 112 56 Z",
};
const slice = ({ white = 1, grey = 1, k = 1.55, x = 360, y = 300, more = "" } = {}) => at(x, y, group(white, solid(WHITE, C.white, { edge: 3 }), line("M0 -116 V-22", tone(C.white, -0.35), 3)) + group(grey, solid(GREY, C.grey, { edge: 2 })) + more, `scale(${k})`);
const backFront = word(360, 46, "Back") + word(360, 558, "Front");

/** The cord with its roots, which join into one nerve on the right. */
const IN = "M560 306 C528 300 510 280 494 250 C470 214 430 196 392 200 C360 202 330 214 306 226";
const OUT = "M286 390 C330 408 380 424 432 412 C486 400 512 360 560 330";
const roots = (on) => {
  const o = (k) => (on === "all" || on.includes(k) ? 1 : 0.34);
  const pale = tone(C.nerve, 0.4);
  return [
    group(o("cord"), slice({ k: 0.98, x: 200, y: 310 })),
    group(o("in"), pipe("M572 312 C528 306 510 280 494 250 C470 214 430 196 392 200 C360 202 330 214 306 226", 34, pale), ball(462, 218, 48, pale, { ry: 34, turn: 38 })),
    group(o("out"), pipe("M572 326 C512 360 486 400 432 412 C380 424 330 408 296 392", 34, pale)),
    group(o("nerve"), pipe("M566 319 H760", 50, pale)),
    group(o("in"), line(IN + (on === "all" || on.includes("cord") ? " L270 240" : ""), C.dark, 7), ball(462, 218, 13, C.dark), on.includes?.("bodies") ? ball(440, 208, 12, C.dark) + ball(484, 236, 12, C.dark) + ball(456, 238, 12, C.dark) : ""),
    group(o("out"), line(OUT, C.blood, 7)),
    group(o("nerve"), line("M560 306 H760", C.dark, 7) + line("M560 330 H760", C.blood, 7)),
  ].join("");
};

/* ---------- a pathway, from the brain to the cord ---------- */
const HEAD = "M230 96 C214 40 262 14 306 22 C330 2 390 2 414 22 C458 14 506 40 490 96 C486 132 440 140 408 130 L396 178 H324 L312 130 C280 140 234 132 230 96 Z";
const climb = (d, c, up, cross, label) => group(0.9, solid(HEAD, C.brain) + line("M360 16 V122", tone(C.brain, -0.3), 4) + solid("M324 178 H396 L404 226 C404 246 392 256 390 270 V600 H330 V270 C328 256 316 246 316 226 Z", C.white) + line("M360 190 V600", tone(C.white, -0.3), 3)) + line(d, "#fff", 17, 'opacity="0.85"') + (up ? arrow(d, c, 10) : arrow(d, c, 10)) + ring(...cross, 27) + word(...label[0], label[1], { begin: true, size: 24 });

/* ---------- what wraps the brain ---------- */
const FOLDS = "M-20 380 C10 330 104 316 134 364 C146 388 138 460 156 474 C176 460 168 388 184 360 C216 314 320 314 348 364 C360 392 352 480 372 494 C392 480 384 396 400 364 C428 318 520 318 546 362 C558 386 552 452 570 466 C590 452 582 386 598 360 C626 320 700 326 740 376";
const layers = (on) => {
  const o = (k) => (on === "all" || on === k ? 1 : 0.34);
  const strand = [30, 90, 210, 268, 322, 440, 500, 628, 690].map((x, i) => line(`M${x} 262 L${x + (i % 2 ? -12 : 12)} ${344 + (i % 3) * 5}`, "#fff", 3.5)).join("");
  return [
    group(on === "all" ? 1 : 0.5, solid("M-20 40 H740 V150 H-20 Z", C.bone), range(26).map((i) => `<ellipse cx="${10 + i * 28.500}" cy="${92 + (i % 3) * 9 - 9}" rx="${8 + (i % 3) * 2}" ry="6" fill="${tone(C.bone, -0.25)}"/>`).join("")),
    group(o("fluid"), `<path d="${FOLDS} V250 H-20 Z" fill="${C.fluid}"/>`, strand),
    group(on === "all" ? 1 : 0.5, solid(`${FOLDS} V620 H-20 Z`, C.brain)),
    group(on === "all" || on === "fluid" ? 1 : 0.5, ball(570, 318, 21, C.blood), ball(372, 330, 17, C.blood)),
    group(o("dura"), solid("M-20 150 H740 V232 H-20 Z", "#a9634f"), line("M-20 190 H740", tone("#a9634f", -0.4), 3, 'stroke-dasharray="8 10"')),
    group(o("arachnoid"), line("M-20 240 H740", tone(C.purple, -0.35), 19), line("M-20 240 H740", C.purple, 14)),
    group(o("pia"), line(FOLDS, tone(C.green, -0.35), 17), line(FOLDS, C.green, 12)),
  ].join("");
};

/* ---------- the arteries of the brain ---------- */
const SIDE = "M92 330 C70 250 104 160 188 110 C280 56 420 52 516 104 C600 150 644 230 632 306 C626 352 600 372 566 372 C540 372 530 384 510 392 C470 420 360 436 286 432 C240 428 216 410 206 384 C160 392 104 378 92 330 Z";
const CEREB = "M448 420 C520 400 606 388 612 434 C612 486 540 508 486 494 C452 484 436 446 448 420 Z";
const STEM = "M372 420 C400 430 440 424 450 440 C452 500 430 540 428 600 H380 C388 540 372 480 372 420 Z";
const INNER = "M92 320 C74 236 116 150 196 106 C290 56 420 54 512 104 C596 150 640 226 632 300 C628 346 600 366 560 366 C500 372 452 352 430 318 C420 268 396 236 344 234 C284 236 250 270 256 316 C262 344 288 352 286 372 C240 398 110 384 92 320 Z";
const CALLOSUM = "M266 330 C240 290 262 226 344 222 C408 222 444 262 442 316 C430 330 418 322 416 306 C410 272 386 256 344 258 C300 260 284 290 292 318 C290 336 276 342 266 330 Z";
const furrows = "M150 190 C190 210 200 250 190 290 M250 110 C262 150 300 170 296 210 M352 72 C346 130 380 170 366 236 M440 86 C426 140 460 180 446 236 M540 140 C510 180 540 220 520 262 M600 230 C570 250 580 290 556 312 M124 296 C160 310 180 340 176 366 M260 396 C320 370 400 366 470 330";
const outer = (paint) => solid(STEM, C.bone, { o: 0.55 }) + solid(CEREB, C.brain, { o: 0.5 }) + solid(SIDE, tone(C.brain, 0.4)) + inside(SIDE, paint) + inside(SIDE, line(furrows, tone(C.brain, -0.35), 4, 'opacity="0.55"') + line("M206 384 C260 350 340 320 440 286 C466 278 480 262 486 246", tone(C.brain, -0.45), 7)) + line(SIDE, tone(C.brain, -0.4), 3);
const middle = (paint) => solid(STEM, C.bone, { o: 0.55 }) + solid(CEREB, C.brain, { o: 0.5 }) + solid(INNER, tone(C.brain, 0.4)) + inside(INNER, paint) + inside(INNER, line("M190 170 C250 130 330 128 400 146 C470 164 500 214 498 262 M470 150 C486 120 500 110 506 90 M520 232 C560 226 600 240 640 226 M300 82 C306 100 300 118 310 130", tone(C.brain, -0.35), 4, 'opacity="0.55"')) + line(INNER, tone(C.brain, -0.4), 3) + solid(CALLOSUM, C.white);
const wash = (d) => `<path d="${d}" fill="${C.blood}" opacity="0.62"/>`;

const skullBase = () => {
  const v = (d, w, o = 1) => pipe(d, w, C.blood, { o });
  return group(0.5, solid("M360 20 C280 20 200 70 196 170 C150 200 110 270 120 350 C130 440 220 500 290 520 C330 560 390 560 430 520 C500 500 590 440 600 350 C610 270 570 200 524 170 C520 70 440 20 360 20 Z", C.brain) + line("M360 24 V200 M360 440 V540 M196 170 C240 190 280 190 306 226 M524 170 C480 190 440 190 414 226", tone(C.brain, -0.35), 5) + solid("M312 370 H408 C424 420 404 470 392 600 H328 C316 470 296 420 312 370 Z", C.bone)) +
    v("M345 178 C338 130 340 90 330 50 M375 178 C382 130 380 90 390 50", 15, 0.75) + v("M290 248 C230 236 196 220 150 246 M430 248 C490 236 524 220 570 246", 19, 0.75) + v("M322 350 C264 350 220 376 190 424 M398 350 C456 350 500 376 530 424", 16, 0.75) + v("M360 350 V480 M360 478 C340 510 320 540 316 610 M360 478 C380 510 400 540 404 610", 20, 0.75) +
    v("M345 180 H375 M345 180 C322 200 300 220 292 246 C292 290 306 326 322 348 C336 356 350 354 360 348 C370 354 384 356 398 348 C414 326 428 290 428 246 C420 220 398 200 375 180", 19) + ball(292, 248, 20, C.blood) + ball(428, 248, 20, C.blood);
};

/* ---------- the body mapped on one half of the brain ---------- */
const edge = (deg, r) => [150 + 400 * r * Math.cos((deg * Math.PI) / 180), 420 - 300 * r * Math.sin((deg * Math.PI) / 180)];
const mapped = () => {
  const arc = (a, b) => `M${edge(a, 1).map(Math.round)} A400 300 0 0 1 ${edge(b, 1).map(Math.round)}`;
  const put = (deg, r, body, turn = 0) => at(...edge(deg, r).map(Math.round), body, `rotate(${turn})`);
  const c = C.skin;
  return solid("M150 118 C360 116 552 236 552 424 C552 480 500 510 450 500 C400 540 300 560 250 500 C210 470 150 460 150 400 Z", tone(C.brain, 0.25)) + line("M150 260 V130", C.green, 34) + line(arc(88, 74), C.purple, 34) + line(arc(70, 56), C.dark, 34) + line(arc(52, 28), C.orange, 34) + line(arc(24, -8), C.blood, 34) +
    at(62, 226, solid("M10 -60 h26 v70 c18 2 26 8 26 20 h-52 z", c)) + put(81, 1.2, solid("M-34 -30 C-16 -38 16 -38 34 -30 C30 -12 24 0 26 30 H-26 C-24 0 -30 -12 -34 -30 Z", c)) + put(63, 1.17, solid("M-46 14 C-50 -4 -38 -14 -26 -12 L2 -4 L26 -34 C34 -42 48 -32 42 -20 L16 18 C10 26 2 26 -4 24 Z", c), 10) +
    put(41, 1.2, solid("M-38 40 C-46 10 -40 -8 -34 -14 L-40 -58 C-38 -68 -26 -68 -24 -58 L-18 -22 L-16 -72 C-12 -82 -2 -82 0 -72 L2 -22 L10 -66 C14 -76 24 -74 26 -64 L20 -16 L36 -46 C42 -54 52 -48 50 -40 L34 6 C30 26 24 36 18 46 Z", c), 50) +
    put(6, 1.16, solid("M-34 -54 C0 -74 44 -56 44 -14 C44 -4 56 6 54 12 C50 18 44 16 42 18 C44 44 30 60 2 58 C-30 56 -46 30 -46 -4 C-46 -30 -44 -46 -34 -54 Z", c) + `<circle cx="18" cy="-16" r="5" fill="${C.ink}"/>` + line("M16 32 C26 36 34 32 40 28", tone(C.blood, -0.1), 8));
};

/* ---------- a body, from the front ---------- */
export const BODY = "M360 14 C392 14 410 40 408 72 C406 96 396 110 386 118 C386 132 392 140 412 146 C446 154 466 162 472 196 C480 250 492 300 508 356 C512 374 506 392 496 392 C486 392 482 378 476 364 C460 320 446 280 438 238 C436 280 432 310 434 340 C444 400 436 460 428 520 C424 556 424 580 428 610 H386 C380 540 372 460 364 392 H356 C348 460 340 540 334 610 H292 C296 580 296 556 292 520 C284 460 276 400 286 340 C288 310 284 280 282 238 C274 280 260 320 244 364 C238 378 234 392 224 392 C214 392 208 374 212 356 C228 300 240 250 248 196 C254 162 274 154 308 146 C328 140 334 132 334 118 C324 110 314 96 312 72 C310 40 328 14 360 14 Z";
const person = (o = 0.6) => solid(BODY, C.skin, { o });
const cordIn = (d = "M360 96 V286") => ball(360, 60, 34, C.brain, { ry: 30 }) + pipe(d, 15, C.nerve);
const gut = (x, y, k = 1) => at(x, y, pipe("M-46 -20 C-20 -40 40 -36 46 -16 C48 6 -40 -8 -44 14 C-46 34 40 16 44 36 C40 56 -30 50 -40 44", 19, C.flesh), `scale(${k})`);
const eye = (x, y, big) => ball(x, y, 46, "#f7f7f2", { ry: 30 }) + `<circle cx="${x}" cy="${y}" r="24" fill="${C.dark}"/><circle cx="${x}" cy="${y}" r="${big ? 17 : 7}" fill="${C.ink}"/>`;
const pipes = (x, y, wide) => at(x, y, pipe(`M0 -44 V-8 M0 -8 C-6 14 -26 20 -34 40 M0 -8 C6 14 26 20 34 40`, wide ? 25 : 13, C.lung));

export { CEREB, climb, eye, outer, SIDE, slice, STEM };

export default {
  "neuro:grey-matter": () => [slice({ white: 0.4 }) + backFront, "The spinal cord cut across, with the H-shaped centre picked out."],
  "neuro:white-matter": () => [slice({ grey: 0.4 }) + backFront, "The spinal cord cut across, with the pale outer part picked out."],
  "neuro:anterior-horn": () => [slice({ white: 0.5, grey: 0.55, more: both(HORN.front) }) + backFront, "The spinal cord cut across, with the front part of its grey centre picked out in green on both sides."],
  "neuro:posterior-horn": () => [slice({ white: 0.5, grey: 0.55, more: both(HORN.back) }) + backFront, "The spinal cord cut across, with the back part of its grey centre picked out in green on both sides."],
  "neuro:dorsal-columns": () => [slice({ grey: 0.7, more: solid(TRACT.columns, C.dark) + `<g transform="scale(-1 1)">${solid(TRACT.columns, C.dark)}</g>` }) + backFront, "The spinal cord cut across, with the strip between the two back horns picked out in blue."],
  "neuro:corticospinal-tract": () => [climb("M312 60 C320 120 330 160 338 190 C344 226 378 226 378 262 V540", C.blood, false, [359, 228], [[420, 228], "Crosses in the medulla"]), "A pathway running down from one side of the brain, crossing over at the bottom of the brainstem, and going on down the other side of the cord."],
  "neuro:spinothalamic-tract": () => [climb("M470 470 H392 C372 470 346 460 342 420 V240 C342 180 320 130 312 76", C.green, true, [362, 460], [[420, 416], "Crosses in the cord"]), "A pathway entering one side of the cord, crossing over close to where it came in, and climbing the other side to the brain."],
  "neuro:brown-sequard-syndrome": () => [slice({ k: 1.3, y: 290, more: inside("M0 -140 H200 V140 H0 Z", solid(WHITE, "#7d5a55", { flat: true })) + line("M50 -40 L130 40 M130 -40 L50 40", "#fff", 20) + line("M50 -40 L130 40 M130 -40 L50 40", C.blood, 13) }) + word(610, 500, "Movement lost", { size: 23 }) + word(610, 546, "on this side", { size: 23 }) + word(118, 500, "Pain, temperature", { size: 23 }) + word(118, 546, "lost on this side", { size: 23 }), "The spinal cord cut across, with one half damaged. Movement is lost on the damaged side, and pain and temperature on the other."],
  "neuro:spinal-nerve": () => [roots(["nerve"]) + ring(640, 318, 52), "The spinal cord with two roots on one side, and a ring round the single nerve they join to make."],
  "neuro:dorsal-root-ganglion": () => [roots(["in", "bodies"]) + ring(462, 218, 66), "The spinal cord with its roots, and a ring round the swelling on the back one, which has nerve cell bodies inside."],
  "neuro:interneuron": () => [slice({ grey: 0.75, white: 0.5, more: "" }) + line("M690 96 C560 100 520 150 470 210", C.dark, 11) + line("M452 372 C500 460 560 520 690 530", C.blood, 11, 'opacity="0.5"') + pipe("M462 220 C426 250 420 290 440 344", 13, C.green) + ball(430, 270, 25, C.green) + ball(430, 270, 10, C.purple) + ball(452, 372, 26, C.blood, { o: 0.6 }) + ball(466, 214, 9, C.dark), "Inside the spinal cord, a short green nerve cell joins the blue one coming in to the red one going out."],
  "neuro:reflex-arc": () => [
    slice({ k: 0.92, x: 206, y: 186 }) + pipe("M470 480 C540 440 620 440 700 470 C660 540 540 560 470 480 Z", 4, C.muscle) + solid("M430 490 C500 420 620 420 700 480 C620 560 500 560 430 490 Z", C.muscle) + ball(560, 488, 54, "#fff", { ry: 15 }) +
      arrow("M562 470 C560 330 520 110 400 92 C330 84 290 110 276 206", C.dark, 10) + ball(420, 95, 19, C.dark) + arrow("M268 246 C330 330 380 380 446 452", C.blood, 10) + ball(268, 240, 16, C.blood),
    "A signal running from a sensor in a muscle, up a blue nerve cell to the spinal cord, and back down a red one to the same muscle.",
  ],
  "neuro:epidural-space": () => {
    const v = "M360 20 C330 60 340 110 318 150 C260 150 180 130 90 170 C80 196 90 214 120 216 C170 212 200 220 214 250 C196 280 186 320 190 350 C150 400 160 560 360 576 C560 560 570 400 530 350 C534 320 524 280 506 250 C520 220 550 212 600 216 C630 214 640 196 630 170 C540 130 460 150 402 150 C380 110 390 60 360 20 Z";
    return [group(0.75, solid(v, C.bone)) + ball(360, 264, 128, C.fat, { ry: 100, edge: 4 }) + [[272, 300], [452, 296], [300, 206], [420, 208], [360, 352]].map(([x, y]) => ball(x, y, 11, C.dark)).join("") + ball(360, 262, 88, "#a9634f", { ry: 66, o: 0.8 }) + ball(360, 262, 78, C.fluid, { ry: 57, o: 0.85 }) + slice({ k: 0.3, x: 360, y: 264, white: 1 }) + arrow("M560 60 C520 100 480 140 440 194"), "A bone of the spine seen from above. Inside its opening, an arrow points to a layer of yellow fat with small veins in it, outside the cord's covering."];
  },
  "neuro:meninges": () => [layers("all"), "Layers under the skull: a thick brown one, a thin purple one, blue fluid, and a green one that follows the folds of the brain."],
  "neuro:dura-mater": () => [layers("dura"), "The layers between the skull and the brain, with the thick outer one picked out."],
  "neuro:arachnoid-mater": () => [layers("arachnoid"), "The layers between the skull and the brain, with the thin middle one picked out. It goes straight across the grooves."],
  "neuro:pia-mater": () => [layers("pia"), "The layers between the skull and the brain, with the innermost one picked out. It follows every fold."],
  "neuro:subarachnoid-space": () => [layers("fluid"), "The layers between the skull and the brain, with the fluid-filled gap picked out. Fine strands and arteries cross it."],
  "neuro:circle-of-willis": () => [skullBase(), "The underside of the brain, with a ring of arteries at its centre and branches leading off it."],
  "neuro:middle-cerebral-artery": () => [outer(wash("M96 330 C100 230 160 170 260 140 C380 110 480 140 540 210 C576 260 560 330 520 352 C440 400 330 410 206 384 Z")) + pipe("M236 420 C270 380 300 350 344 330 M344 330 C330 280 300 240 250 210 M344 330 C370 270 360 210 372 150 M344 330 C410 300 450 250 480 190 M344 330 C420 330 470 320 520 300 M344 330 C390 360 430 370 470 368", 12, C.blood), "The outer side of the brain, with nearly all of it shaded and one artery branching over it."],
  "neuro:anterior-cerebral-artery": () => [middle(wash("M92 320 C74 236 116 150 196 106 C290 56 420 54 480 90 C470 140 460 190 446 236 C420 210 380 210 344 214 C270 216 230 270 250 330 L200 390 Z")) + pipe("M300 400 C250 370 228 300 252 248 C280 200 370 190 440 210 M246 262 C200 240 170 220 140 220 M268 222 C250 180 230 150 220 130 M330 200 C330 160 320 130 330 90 M400 200 C410 160 420 130 420 100", 12, C.blood), "The inner side of the brain, with its front and top shaded and one artery curving over the middle."],
  "neuro:posterior-cerebral-artery": () => [middle(wash("M640 240 C600 200 560 200 520 206 C500 250 470 300 440 330 C470 372 560 380 640 350 Z")) + pipe("M410 430 C430 380 460 350 500 330 M500 330 C540 310 570 290 606 284 M500 330 C530 336 570 340 596 330 M480 344 C500 290 520 260 540 236", 12, C.blood), "The inner side of the brain, with the back shaded and one artery running to it."],
  "neuro:homunculus": () => [mapped(), "Half the brain cut from side to side, with a leg, trunk, arm, large hand and large face laid out along its surface."],
  "neuro:blood-brain-barrier": () => [
    ball(360, 300, 176, C.blood, { edge: 0 }) + range(5).map((i) => { const a = i * 72 + 8; const p = (r, d) => polar(360, 300, r, a + d); return solid(`M${p(186, 0)} A186 186 0 0 1 ${p(186, 69)} L${p(146, 69)} A146 146 0 0 0 ${p(146, 0)} Z`, C.flesh) + ball(...p(168, 34), 26, C.purple, { ry: 11, turn: a + 124 }); }).join("") + range(5).map((i) => { const [x, y] = polar(360, 300, 166, i * 72 + 5); const [x2, y2] = polar(360, 300, 192, i * 72 + 4.5); const [x3, y3] = polar(360, 300, 140, i * 72 + 5.5); return line(`M${x2} ${y2} L${x} ${y} L${x3} ${y3}`, C.ink, 7); }).join("") +
      range(7).map((i) => { const a = i * 51.4 + 20; const [x, y] = polar(360, 300, 205, a); return at(x, y, solid("M-60 -14 C-40 -22 40 -22 60 -14 C54 8 24 14 16 40 L10 92 H-10 L-16 40 C-24 14 -54 8 -60 -14 Z", C.green), `rotate(${a - 90})`); }).join("") + ball(330, 270, 54, tone(C.blood, 0.08), { ry: 40, turn: -20 }) + [[420, 340], [392, 372], [446, 304]].map(([x, y]) => solid(`M${x} ${y - 14} l13 22 h-26 Z`, C.orange)).join(""),
    "A small blood vessel cut across. The cells of its wall are sealed tightly together, with green feet pressed round the outside.",
  ],
  "neuro:somatic-nervous-system": () => [person() + solid("M424 196 C444 200 452 250 462 290 C440 280 430 240 424 196 Z", C.muscle) + solid("M384 380 C416 370 430 410 416 480 C396 490 384 440 384 380 Z", C.muscle) + cordIn() + arrow("M366 170 C400 170 420 200 438 236", C.blood, 8) + arrow("M366 286 C388 306 396 350 400 396", C.blood, 8) + arrow("M226 380 C244 320 268 230 296 204 C316 188 336 186 352 184", C.dark, 8), "A body with the brain and cord. Red arrows run out to muscles in the arm and leg, and a blue one runs in from the skin of the hand."],
  "neuro:autonomic-nervous-system": () => [
    pipes(360, 96, true) + heart(356, 296, 2.1) + gut(360, 486, 1.5) +
      [[130, C.orange, 1], [590, C.green, -1]].map(([x, c, s]) => pipe(`M${x} 300 L${x + 1} 300`, 76, c) + arrow(`M${x + 20 * s} 254 C${x + 50 * s} 170 ${x + 100 * s} 110 ${x + 160 * s} 100`, c, 11) + arrow(`M${x + 48 * s} 300 H${x + 140 * s}`, c, 11) + arrow(`M${x + 20 * s} 346 C${x + 50 * s} 430 ${x + 90 * s} 480 ${x + 140 * s} 486`, c, 11)).join("") +
      word(130, 380, "Fight or flight", { size: 26 }) + word(590, 380, "Rest and digest", { size: 26 }),
    "Two sources, orange for fight or flight and green for rest and digest. Arrows from both go to the airways, the heart and the gut.",
  ],
  "neuro:sympathetic-nervous-system": () => [group(0.7, person(0.7)) + cordIn() + pipe("M360 190 V258", 21, C.orange) + word(262, 232, "T1–L2") + eye(590, 90, true) + heart(586, 268, 2.1) + pipes(586, 464, true) + arrow("M376 206 C440 180 480 130 530 100", C.orange, 9) + arrow("M376 230 C430 236 470 250 508 262", C.orange, 9) + arrow("M376 256 C440 300 480 400 536 446", C.orange, 9) + line("M660 236 l14 -14 M668 270 h20 M660 302 l14 12", C.blood, 8), "Orange lines from the middle of the spinal cord to a wide pupil, a fast heart and wide airways."],
  "neuro:parasympathetic-nervous-system": () => [group(0.7, person(0.7)) + cordIn() + pipe("M360 270 V290", 21, C.green) + ball(360, 86, 13, C.green) + word(250, 280, "S2–S4") + eye(590, 90, false) + heart(586, 268, 1.7) + gut(590, 456, 1.5) + arrow("M376 82 C430 74 480 78 530 88", C.green, 9) + arrow("M376 90 C430 130 480 220 520 254", C.green, 9) + arrow("M374 96 C420 220 440 400 506 440", C.green, 9), "Green lines from the brainstem to a small pupil, a slower heart and a busy gut. The lowest part of the cord is marked too."],
};
