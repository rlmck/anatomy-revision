import { arrow, at, ball, C, figure, group, inside, line, pipe, polar, range, ring, round, solid, tone, word } from "./kit.mjs";
import { BODY } from "./cord.mjs";

const skin = (d) => line(d, tone(C.skin, -0.35), 6) + round(`<path d="${d}" fill="${C.skin}"/>`);
/** An arm lying on its back, bent at the elbow. */
const arm = (deg, muscle, o = 1) => {
  const [x, y] = polar(330, 400, 250, -deg);
  const [bx, by] = polar(330, 400, 58, -deg);
  return group(o, figure([{ p: [[60, 410], [330, 400]], w: 96 }, { p: [[330, 400], [x, y]], w: 72 }, { p: [[x, y], polar(330, 400, 318, -deg)], w: 54 }], [330, 400, 44]), muscle ? pipe(`M100 366 C160 350 250 340 ${bx} ${by}`, muscle, C.muscle) : "");
};
const HAMMER = (x, y, turn) => at(x, y, pipe("M0 0 V170", 15, C.mist) + solid("M-44 -22 H34 L52 0 L34 22 H-44 Z", C.orange), `rotate(${turn})`);
/** A sitting leg from the side, with the shin swung out by some degrees. */
const knee = (deg, c = C.skin) => {
  const [ax, ay] = polar(420, 220, 250, 90 - deg);
  const [tx, ty] = polar(ax, ay, 84, -deg + 6);
  return figure([{ p: [[60, 220], [420, 220]], w: 108 }, { p: [[420, 226], [ax, ay]], w: 80 }, { p: [[ax, ay], [tx, ty]], w: 48 }], [420, 222, 53], c);
};
/** A lower leg lying along the couch, from the side, and its foot turned at the ankle. */
const lying = (turn, o = 1) => {
  const leg = "M-20 330 C120 318 260 322 400 350 L450 390 C470 430 460 470 420 474 C300 470 120 470 -20 470 Z";
  const foot = "M396 430 C384 372 416 310 428 250 C436 200 440 160 452 128 C462 104 498 104 508 130 C518 168 516 230 524 290 C532 350 540 410 524 446 C512 480 460 486 430 474 C410 466 400 450 396 430 Z";
  const both = `<path d="${leg}"/><path d="${foot}" transform="rotate(${turn} 456 420)"/>`;
  return group(o, `<g fill="${C.skin}" stroke="${tone(C.skin, -0.35)}" stroke-width="6">${both}</g>`, round(`<g fill="${C.skin}">${both}</g>`));
};

export default {
  "neuro:dermatome": () => {
    const hand = "M96 -20 C84 100 100 190 96 250 C70 262 34 282 26 310 C22 332 44 338 60 326 C74 316 88 310 98 312 C94 350 92 400 90 440 C92 462 114 462 118 440 L124 372 L126 460 C130 484 154 482 156 460 L156 370 L168 448 C174 468 194 464 192 444 L184 360 L200 412 C208 428 226 420 222 402 C214 360 216 320 206 270 C196 190 214 100 204 -20 Z";
    const leg = "M-52 -40 C-70 90 -84 170 -48 280 C-40 330 -46 350 -54 384 C-58 420 -30 430 6 426 L136 430 C164 428 164 398 142 390 C100 374 62 356 50 316 C42 240 66 120 52 -40 Z";
    const paint = (d, c) => `<path d="${d}" fill="${c}" opacity="0.8"/>`;
    return [skin(hand) + inside(hand, paint("M60 60 C110 100 130 200 124 270 C110 300 96 320 60 350 H0 V60 Z", C.dark)) + at(330, 40, skin(leg) + inside(leg, paint("M10 60 C40 160 30 260 40 320 C40 350 0 380 -30 370 C-30 280 -50 160 -20 60 Z", C.orange))) + at(548, 150, skin("M-46 -40 C-52 40 -46 120 -44 170 C-40 220 -46 240 -54 274 C-58 310 -30 320 6 316 L136 320 C164 318 164 288 142 280 C100 264 62 246 50 206 C44 130 52 40 50 -40 Z") + inside("M-46 -40 C-52 40 -46 120 -44 170 C-40 220 -46 240 -54 274 C-58 310 -30 320 6 316 L136 320 C164 318 164 288 142 280 C100 264 62 246 50 206 C44 130 52 40 50 -40 Z", paint("M-80 250 C-20 240 60 290 170 296 V340 H-80 Z", C.green))) + word(140, 540, "C6: thumb", { size: 23 }) + word(346, 540, "L4: inner calf", { size: 23 }) + word(590, 540, "S1: outer foot", { size: 23 }), "Three patches of skin: the thumb side of a forearm and hand, the inner side of a calf and ankle, and the outer edge of a foot."];
  },
  "neuro:muscle-spindle": () => [
    solid("M-20 250 C120 90 600 90 740 250 V350 C600 510 120 510 -20 350 Z", C.muscle, { o: 0.75 }) + range(7).map((i) => line(`M-20 ${270 + i * 10} C160 ${150 + i * 50} 560 ${150 + i * 50} 740 ${270 + i * 10}`, tone(C.muscle, -0.28), 4, 'opacity="0.55"')).join("") +
      solid("M96 300 C190 280 260 214 360 214 C460 214 530 280 624 300 C530 320 460 386 360 386 C260 386 190 320 96 300 Z", C.white) + [270, 300, 330].map((y) => pipe(`M120 300 C240 ${y} 480 ${y} 600 300`, 13, C.flesh)).join("") + range(7).map((i) => line(`M${294 + i * 22} 250 C${282 + i * 22} 280 ${306 + i * 22} 320 ${294 + i * 22} 350`, C.dark, 7)).join("") + pipe("M360 250 C360 180 400 90 500 -20", 15, C.dark),
    "A long thin capsule lying inside a muscle, with a blue nerve coiled round the small fibres in it.",
  ],
  "neuro:golgi-tendon-organ": () => {
    const b = "M-20 170 C120 130 280 170 396 270 C420 290 420 310 396 330 C280 430 120 470 -20 430 Z";
    return [solid("M330 226 C400 270 470 276 740 270 V330 C470 324 400 330 330 374 Z", C.band) + solid(b, C.muscle) + inside(b, range(7).map((i) => line(`M-20 ${190 + i * 37} C160 ${186 + i * 38} 300 ${240 + i * 20} 410 ${288 + i * 4}`, tone(C.muscle, -0.28), 5, 'opacity="0.55"')).join("")) + range(3).map((i) => line(`M420 ${286 + i * 14} H740`, tone(C.band, -0.25), 3)).join("") + range(6).map((i) => line(`M${430 + i * 20} 276 C${440 + i * 20} 288 ${424 + i * 20} 306 ${436 + i * 20} 326`, C.dark, 7)).join("") + pipe("M482 276 C482 190 520 90 600 -20", 15, C.dark) + ring(484, 300, 82, C.mark, 62), "The end of a muscle where it becomes a pale tendon, with a ring round a blue nerve ending woven into the join."];
  },
  "neuro:spasticity": () => [arm(18, 0, 0.32) + arm(70, 66) + arrow("M520 126 C552 142 574 162 588 188", C.blood, 15) + line("M566 226 L618 190", C.blood, 11) + word(566, 74, "Fast: catches", { size: 24 }) + arrow("M668 200 C692 250 692 300 672 350", C.mist, 9) + word(590, 460, "Slow: gives", { size: 24 }), "A bent arm with a tight muscle. Pulled straight fast, it catches early. Pulled slowly, it goes much further."],
  "neuro:hypotonia": () => [figure([{ p: [[60, 130], [330, 190]], w: 92 }, { p: [[330, 190], [420, 400]], w: 68 }, { p: [[420, 400], [414, 500]], w: 50 }], [330, 192, 42]) + pipe("M110 180 C180 236 260 246 330 226", 34, C.muscle, { o: 0.6 }) + arrow("M490 300 C510 360 508 420 490 476", C.mist, 9), "An arm lifted at the shoulder with a pale, slack muscle. The forearm and hand hang limp."],
  "neuro:hyperreflexia": () => [group(0.3, knee(0)) + group(0.45, knee(22)) + knee(66) + arrow("M470 540 C590 520 690 440 700 330", C.blood, 14) + HAMMER(486, 268, -124), "A knee tapped just below the kneecap. The shin swings up much further than its faint starting place."],
  "neuro:clonus": () => [lying(20, 0.4) + lying(-9) + arrow("M610 330 C626 270 620 200 590 140", C.blood, 11) + arrow("M640 90 C674 160 682 230 668 300", C.blood, 11) + line("M60 180 h40 l16 -70 l22 116 l22 -116 l22 116 l22 -116 l22 116 l22 -116 l20 70 h60", C.blood, 8), "A foot beating up and down again and again, with a jagged line showing each beat."],
  "neuro:babinski-sign": () => {
    const toes = [[226, 118, 25], [180, 142, 22], [146, 172, 20], [120, 206, 18]];
    return [skin("M264 160 C330 130 420 150 436 220 C448 280 418 330 424 390 C432 450 430 540 350 560 C270 566 250 500 236 430 C224 370 150 330 126 270 C116 226 200 190 264 160 Z") + toes.map(([x, y, r], i) => ball(x - 6, y + 4, r, C.skin, { ry: r * 1.5, turn: -38 + i * -6 })).join("") + at(0, 0, skin("M330 150 C322 100 330 36 370 24 C410 20 420 70 414 110 C410 140 404 160 396 172 Z"), "rotate(8 370 160)") + arrow("M300 540 C230 470 200 380 150 300 C146 256 220 230 320 216", C.mark, 10) + arrow("M480 170 C520 130 516 70 470 34", C.blood, 14), "The sole of a foot. A blue line strokes up its outer edge and across under the toes, and a red arrow shows the big toe bending up."];
  },
  "neuro:fasciculation": () => {
    const leg = "M210 -20 C190 80 176 170 214 290 C250 400 262 480 250 620 H440 C436 480 470 400 500 290 C530 170 510 80 490 -20 Z";
    return [skin(leg) + inside(leg, solid("M250 -30 C200 100 214 240 290 340 C330 300 346 200 340 -30 Z", C.muscle, { o: 0.42 }) + solid("M460 -30 C510 100 496 240 420 340 C380 300 362 200 368 -30 Z", C.muscle, { o: 0.42 })) + [0, 1, 2].map((i) => `<ellipse cx="292" cy="176" rx="${26 + i * 24}" ry="${14 + i * 14}" stroke="${C.blood}" stroke-width="${8 - i * 2}" opacity="${1 - i * 0.24}"/>`).join("") + line("M150 120 l-32 -18 M136 176 h-38 M150 232 l-32 18", C.blood, 8), "A calf from behind, with ripples in one small patch of the muscle."];
  },
  "neuro:spinal-shock": () => {
    const y = 226;
    return [solid(BODY, C.skin, { o: 0.7 }) + inside(BODY, `<rect x="284" y="${y}" width="152" height="360" fill="#75818a" opacity="0.72"/>`) + ball(360, 60, 34, C.brain, { ry: 30 }) + pipe(`M360 96 V${y - 12}`, 17, C.nerve) + pipe(`M360 ${y + 14} V286`, 17, C.mist) + line(`M300 ${y} l26 -16 l18 26 l26 -26 l20 26 l28 -18`, C.blood, 11) + word(480, 460, "Floppy, for now", { begin: true, size: 24 }), "A body with the spinal cord injured in the middle of the back. Everything below the injury is grey."];
  },
};
