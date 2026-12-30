import { lungsAt } from "./heart.mjs";
import { arrow, at, ball, C, define, dice, group, inside, line, pipe, polar, range, redCell, ring, solid, tone, word } from "./kit.mjs";

/* ---------- the two lungs in the chest, from the front ---------- */
/** The bases of the lungs rest on the diaphragm, so they're a little shorter than first drawn. */
const shorter = (d, k) => d.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${x} ${Math.round(+y > 100 ? 100 + (y - 100) * k : +y)}`);
const RIGHT_FULL = "M326 150 C300 84 236 86 200 150 C160 222 134 330 138 430 C140 470 176 464 214 446 C258 426 306 420 322 400 C336 330 340 220 326 150 Z";
const LEFT_FULL = "M394 150 C420 84 484 86 520 150 C560 222 586 330 582 430 C580 470 544 464 506 446 C470 430 436 424 420 398 C400 370 398 340 402 310 C386 260 382 200 394 150 Z";
const RIGHT = shorter(RIGHT_FULL, 0.89);
const LEFT = shorter(LEFT_FULL, 0.89);
const CHEST = "M360 60 C270 50 190 70 150 150 C104 240 90 350 96 470 C180 440 290 426 360 432 C430 426 540 440 624 470 C630 350 616 240 570 150 C530 70 450 50 360 60 Z";
const SIDE = pipe("M360 150 C340 190 310 200 262 226", 24, C.air) + pipe("M262 226 C230 240 210 260 196 300 M262 226 C262 270 252 310 246 350 M300 206 C290 180 276 164 256 148", 13, C.air);
const HALF = pipe("M360 -10 V150", 34, C.air) + SIDE;
const TREE = HALF + `<g transform="translate(716 0) scale(-1 1)">${SIDE}</g>`;
const DOME = "M70 500 C150 408 280 404 360 446 C440 404 570 408 650 500";
/** Everything above the diaphragm. */
const ABOVE = "M70 500 C150 408 280 404 360 446 C440 404 570 408 650 500 L720 500 V-40 H0 V500 Z";
const chest = ({ left = LEFT, tree = 1, rib = 0.5, inner = "" } = {}) =>
  group(rib, solid(CHEST, C.flesh, { edge: 14, o: 0.55 })) + inner + solid(RIGHT, C.lung) + (left ? solid(left, C.lung) : "") + group(tree, TREE) + pipe(DOME, 17, C.muscle);

/* ---------- one air sac and the capillary round it ---------- */
const SAC = "M306 -20 V70 C210 90 150 160 150 246 C150 356 240 430 360 430 C480 430 570 356 570 246 C570 160 510 90 414 70 V-20";
const O2 = (x, y, r = 11) => ball(x, y, r, C.blood);
const CO2 = (x, y, r = 11) => ball(x, y, r, "#5a6b78");
const scatter = (seed, count, x0, y0, x1, y1, make) => { const r = dice(seed); return range(count).map(() => make(Math.round(x0 + r() * (x1 - x0)), Math.round(y0 + r() * (y1 - y0)))).join(""); };
const sac = (inner = "", o = 1) =>
  group(o, pipe("M-30 200 C90 210 60 500 360 500 C660 500 630 210 750 200", 84, tone(C.blood, 0.12)) + `<path d="M-30 200 C90 210 60 500 360 500 C660 500 630 210 750 200" stroke="url(#${define((id) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="110" y1="0" x2="420" y2="0"><stop offset="0" stop-color="${C.dark}"/><stop offset="1" stop-color="${C.dark}" stop-opacity="0"/></linearGradient>`)})" stroke-width="80"/>` + `<path d="${SAC}" fill="${tone(C.air, 0.45)}" stroke="${tone(C.lung, -0.25)}" stroke-width="22"/><path d="${SAC}" stroke="${C.lung}" stroke-width="16"/>`) + inner;
const cells = [[80, 330], [150, 430], [262, 484], [380, 500], [500, 476], [596, 400], [648, 290]].map(([x, y], i) => redCell(x, y, 25, i * 20, i < 2 ? tone(C.dark, -0.1) : C.blood)).join("");

/** A bunch of air sacs at the end of an airway. */
const bunch = (x, y, k, { low = false } = {}) => at(x, y, pipe("M0 -170 C0 -120 0 -90 0 -40", 26, C.air) + [[-56, 6], [54, 0], [-88, 70], [0, 40], [86, 68], [-50, 122], [44, 126], [0, 176]].map(([a, b]) => (low ? ball(a * 0.62, b * 0.5 + 20, 27, C.lung, { ry: 17 }) : ball(a, b, 48, C.lung))).join(""), `scale(${k})`);

/* ---------- air in the lungs over time ---------- */
const [TOP, HIGH, REST, LOW, FLOOR] = [70, 262, 306, 406, 520];
const VOL = { irv: [TOP, HIGH], tv: [HIGH, REST], erv: [REST, LOW], rv: [LOW, FLOOR] };
const HUE = { irv: C.dark, tv: C.orange, erv: C.green, rv: C.purple };
const volumes = (on, wide) => {
  const wave = `M30 ${REST} ` + [0, 1, 2].map((i) => `C${44 + i * 66} ${REST} ${48 + i * 66} ${HIGH} ${62 + i * 66} ${HIGH} C${78 + i * 66} ${HIGH} ${82 + i * 66} ${REST} ${96 + i * 66} ${REST}`).join(" ") + ` C262 ${REST} 262 ${TOP} 300 ${TOP} C346 ${TOP} 342 ${LOW} 390 ${LOW} C420 ${LOW} 416 ${REST} 440 ${REST} C456 ${REST} 460 ${HIGH} 474 ${HIGH} C490 ${HIGH} 494 ${REST} 510 ${REST}`;
  return Object.entries(VOL).map(([k, [a, b]]) => `<rect x="30" y="${a}" width="480" height="${b - a}" fill="${HUE[k]}" opacity="${on.includes(k) ? 0.4 : 0.09}"/>` + `<rect x="534" y="${a + 3}" width="96" height="${b - a - 6}" rx="12" fill="${HUE[k]}" opacity="${on.includes(k) ? 1 : 0.2}"/>`).join("") + line(wave, "#fff", 15, 'opacity="0.75"') + line(wave, C.blood, 8) + (wide ? line(`M656 ${wide[0] + 6} h22 V${wide[1] - 6} h-22`, C.mark, 8) : "") + line(`M30 ${FLOOR} H510`, C.mist, 5);
};

export { ABOVE, bunch, CHEST, chest, CO2, DOME, LEFT, O2, RIGHT, sac, scatter, TREE, volumes };

export default {
  "cardio:bronchioles": () => [pipe("M360 -30 V110", 78, C.air) + pipe("M360 110 C350 180 250 190 200 270 M360 110 C370 180 470 190 520 270", 42, C.lung) + pipe("M200 270 C190 310 150 330 130 372 M200 270 C220 310 250 330 262 372 M520 270 C510 310 470 330 458 372 M520 270 C540 310 574 330 590 372", 25, C.lung) + [130, 262, 458, 590].map((x) => bunch(x, 470, 0.5)).join("") + line("M322 24 h76 M322 64 h76", tone(C.gristle, -0.1), 13), "An airway splitting into smaller and smaller branches, each ending in a bunch of air sacs."],
  "cardio:alveoli": () => [
    pipe("M360 -30 C360 60 350 90 356 150", 50, C.air) + [[262, 210, 78], [452, 200, 76], [180, 330, 78], [540, 330, 80], [300, 340, 84], [430, 340, 80], [246, 460, 78], [470, 464, 78], [360, 500, 74]].map(([x, y, r]) => ball(x, y, r, C.lung) + `<ellipse cx="${x - 10}" cy="${y - 12}" rx="${r * 0.42}" ry="${r * 0.36}" fill="#fff" opacity="0.18"/>`).join("") +
      pipe("M60 180 C150 230 200 270 250 280 C330 300 340 260 400 270 M250 280 C230 340 260 390 330 420 M330 420 C400 440 450 400 500 410", 11, C.dark) + pipe("M400 270 C460 280 520 250 660 180 M500 410 C540 400 580 420 620 380 M400 270 C390 330 420 380 500 410 M330 420 C330 480 300 520 280 540", 11, C.blood),
    "A bunch of small round air sacs at the end of an airway, with a net of fine blood vessels over them.",
  ],
  "cardio:gas-exchange": () => [sac(cells + scatter(3, 12, 220, 130, 500, 300, O2) + scatter(8, 5, 230, 150, 480, 320, CO2) + arrow("M430 330 C450 380 466 420 472 470", C.blood, 12) + arrow("M250 480 C250 430 262 380 280 336", "#5a6b78", 12) + word(560, 556, "O₂ in", { size: 25 }) + word(170, 556, "CO₂ out", { size: 25 })), "An air sac with a small blood vessel round it. Oxygen passes into the blood, and carbon dioxide passes out into the air."],
  "cardio:diffusion": () => [
    `<rect x="40" y="110" width="640" height="380" rx="30" fill="${tone(C.fluid, 0.6)}" stroke="${C.fluid}" stroke-width="5"/>` + range(6).map((i) => `<rect x="352" y="${114 + i * 64}" width="16" height="46" rx="8" fill="${C.lung}"/>`).join("") + scatter(5, 30, 70, 140, 320, 460, (x, y) => ball(x, y, 14, C.orange)) + scatter(14, 7, 410, 150, 650, 450, (x, y) => ball(x, y, 14, C.orange)) + arrow("M250 300 H520", C.mark, 15),
    "Many orange dots on one side of a thin wall and few on the other, with an arrow from the crowded side to the empty one.",
  ],
  "cardio:surfactant": () => [
    `<path d="M360 40 C200 40 110 150 110 290 C110 440 220 540 360 540 C500 540 610 440 610 290 C610 150 520 40 360 40 Z" fill="${tone(C.air, 0.4)}" stroke="${tone(C.lung, -0.25)}" stroke-width="46"/><path d="M360 40 C200 40 110 150 110 290 C110 440 220 540 360 540 C500 540 610 440 610 290 C610 150 520 40 360 40 Z" stroke="${C.lung}" stroke-width="40"/><ellipse cx="360" cy="290" rx="222" ry="222" stroke="${C.fluid}" stroke-width="13"/>` +
      range(34).map((i) => { const [x, y] = polar(360, 290, 210, i * 10.59); const [a, b] = polar(360, 290, 178, i * 10.59 - 2); const [c, d] = polar(360, 290, 178, i * 10.59 + 2); return line(`M${x} ${y} L${a} ${b} M${x} ${y} L${c} ${d}`, C.orange, 4) + ball(x, y, 9, C.orange); }).join("") + [45, 135, 225, 315].map((a) => arrow(`M${polar(360, 290, 60, a)} L${polar(360, 290, 140, a)}`, C.mark, 10)).join(""),
    "An air sac cut open. A layer of orange molecules lines the inside, and arrows show it staying open.",
  ],
  "cardio:ventilation-perfusion-matching": () => [pipe("M360 -30 V150", 70, C.air) + ball(360, 256, 142, C.lung) + ball(360, 256, 116, tone(C.air, 0.4), { edge: 1 }) + arrow("M360 20 V300", C.mark, 19) + pipe("M60 330 C150 480 570 480 660 330", 74, C.blood) + arrow("M170 420 C270 470 440 470 546 424", "#fff", 17) + word(486, 70, "Airflow") + word(360, 540, "Blood flow"), "An air sac with two arrows of the same size: one for the air going in, and one for the blood flowing past."],
  "cardio:hypoxia": () => [sac("", 0.0001) + pipe("M-30 230 H750", 170, tone(C.dark, -0.05)) + [[90, 210], [250, 256], [410, 204], [570, 254]].map(([x, y], i) => redCell(x, y, 62, i * 14 - 20, tone(C.dark, -0.25))).join("") + O2(250, 246, 15) + range(5).map((i) => solid(`M${-60 + i * 170} 410 h160 v130 h-160 Z`, tone(C.fat, 0.1), { edge: 3 }) + ball(20 + i * 170, 476, 24, C.purple)).join("") + [120, 460, 610].map((x) => line(`M${x} 340 V384`, C.mist, 8, 'stroke-dasharray="2 14"')).join("") + arrow("M290 336 V396", C.blood, 9), "Dark blue blood with hardly any red dots of oxygen in it, passing cells that get very little."],
  "cardio:hypercapnia": () => [pipe("M-30 300 H750", 300, tone(C.blood, 0.1)) + [[120, 250], [330, 350], [540, 240]].map(([x, y], i) => redCell(x, y, 74, i * 18 - 20)).join("") + scatter(21, 34, 30, 185, 690, 415, (x, y) => at(x, y, ball(-13, 0, 9, C.blood) + ball(13, 0, 9, C.blood) + ball(0, 0, 11, "#4a5963"))) + word(360, 524, "Too much CO₂"), "A blood vessel crowded with molecules of carbon dioxide between the red blood cells."],
  "cardio:oxygen-saturation": () => [
    solid("M-20 330 H330 C400 330 440 350 440 392 C440 436 400 454 330 454 H-20 Z", C.skin, { edge: 4 }) + solid("M392 356 C426 360 436 376 436 392 C420 396 398 392 384 384 Z", C.pale, { edge: 2 }) + solid("M250 268 H470 C500 268 510 290 510 324 H250 Z M250 460 H510 C510 496 500 516 470 516 H250 Z", C.dark, { edge: 4 }) + pipe("M510 306 V480", 20, C.dark) + `<rect x="288" y="284" width="140" height="34" rx="10" fill="#0e1c26"/>` + `<text x="358" y="311" font-family="Atkinson Hyperlegible Next" font-weight="700" font-size="28" text-anchor="middle" fill="#7ff0b4">97%</text>` + line("M350 330 V452", "#ff6a55", 10, 'opacity="0.75" stroke-dasharray="2 16"') +
      at(580, 130, [[-46, -44], [46, -44], [-46, 44], [46, 44]].map(([x, y]) => ball(x, y, 54, C.purple)).join("") + [[-46, -44], [46, -44], [-46, 44], [46, 44]].map(([x, y]) => ball(x, y, 25, "#fff", { edge: 0, o: 0.85 }) + O2(x, y, 18)).join("")),
    "A clip on a fingertip reading 97 per cent, beside one molecule of haemoglobin, made of four parts, with a red dot of oxygen in each.",
  ],
  "cardio:oxyhaemoglobin-dissociation-curve": () => [line("M96 40 V500 H680", C.mist, 7) + line("M100 496 C190 480 220 400 270 280 C320 160 400 110 660 92", C.blood, 18) + line("M100 496 C190 480 220 400 270 280 C320 160 400 110 660 92", tone(C.blood, 0.4), 5, 'opacity="0.7"') + line("M112 92 H660", C.mist, 3, 'stroke-dasharray="4 12"') + word(400, 548, "Oxygen pressure") + word(214, 56, "Saturation"), "An S-shaped curve. It climbs slowly, then steeply, then flattens out near the top."],
  "cardio:pleura": () => {
    const gap = (d, c) => line(d, c, 40) + line(d, tone(C.fluid, 0.5), 26);
    return [group(0.5, solid(CHEST, C.flesh, { edge: 14, o: 0.55 })) + inside(ABOVE, [RIGHT, LEFT].map((d) => gap(d, C.green)).join("")) + solid(RIGHT, C.lung, { edge: 0 }) + solid(LEFT, C.lung, { edge: 0 }) + line(RIGHT, C.purple, 9) + line(LEFT, C.purple, 9) + TREE + pipe(DOME, 17, C.muscle), "Two lungs in the chest. Each has a purple layer on its surface and a green layer outside that."];
  },
  "cardio:pleural-cavity": () => {
    const wall = (x) => `C${x + 40} 160 ${x + 40} 440 ${x} 620`;
    return [solid(`M-20 -20 H200 ${wall(200)} H-20 Z`, C.flesh) + [90, 300, 510].map((y) => ball(80, y, 62, C.bone, { ry: 48 })).join("") + line(`M218 -20 ${wall(218)}`, C.green, 22) + line(`M284 -20 ${wall(284)}`, tone(C.fluid, 0.2), 94).replace('stroke-width="94"', 'stroke-width="92"') + solid(`M340 -20 ${wall(340)} H740 V-20 Z`, C.lung) + [[470, 90], [600, 180], [480, 270], [620, 350], [490, 450], [610, 540]].map(([x, y]) => ball(x, y, 46, tone(C.lung, 0.35))).join("") + line(`M344 -20 ${wall(344)}`, C.purple, 22) + arrow("M540 40 C440 60 370 130 322 230"), "A close-up of the thin gap, with a little fluid in it, between the layer on the chest wall and the layer on the lung."];
  },
  "cardio:pneumothorax": () => {
    const small = "M396 196 C416 160 446 166 462 206 C480 256 484 300 472 340 C456 356 430 350 418 330 C404 300 398 280 402 262 C392 236 390 214 396 196 Z";
    return [group(0.5, solid(CHEST, C.flesh, { edge: 14, o: 0.55 })) + inside(ABOVE, solid(LEFT_FULL, "#e4f3fb", { edge: 5, flat: true })) + solid(RIGHT, C.lung) + HALF + solid(small, C.lung) + pipe("M360 150 C382 190 402 214 432 236", 20, C.air) + pipe(DOME, 17, C.muscle) + arrow("M650 190 C610 200 580 220 540 250", C.mark, 11) + word(530, 330, "Air"), "Two lungs in the chest. One is full, and the other has shrunk away from the chest wall with air round it."];
  },
  "cardio:pleural-effusion": () => {
    const pool = "M370 330 C430 350 540 340 600 270 V510 H370 Z";
    const lung = shorter(LEFT_FULL, 0.72);
    return [group(0.5, solid(CHEST, C.flesh, { edge: 14, o: 0.55 })) + inside(ABOVE, inside(LEFT_FULL, solid(pool, C.fluid, { edge: 4 })) + inside(pool, line(LEFT_FULL, tone(C.fluid, -0.32), 5))) + solid(RIGHT, C.lung) + solid(lung, C.lung) + TREE.replace("scale(-1 1)", "scale(-1 0.84) translate(0 28)") + pipe(DOME, 17, C.muscle) + arrow("M676 420 C640 412 600 402 556 400"), "Two lungs in the chest. Blue fluid lies under one, between it and the diaphragm and chest wall, and pushes it up."];
  },
  "cardio:atelectasis": () => [bunch(210, 220, 1.05) + bunch(520, 220, 1.05, { low: true }) + ball(520, 118, 26, "#a9b36a") + word(210, 510, "Open") + word(520, 510, "Collapsed"), "Two bunches of air sacs. One is round and open, and the other is shrunken, with a plug blocking its airway."],
  "cardio:compliance": () => [[0, 1].map((i) => { const x = i ? 536 : 184; const k = i ? 1.25 : 0.72; return pipe(`M${x} -20 V${i ? 150 : 200}`, 30, C.air) + ball(x, 296, 118 * k, C.lung, { ry: 122 * k }) + ball(x, 296, 78, C.lung, { ry: 82, o: 0.35 }) + [0, 90, 180, 270].map((a) => arrow(`M${polar(x, 296, 26, a + 45)} L${polar(x, 296, i ? 104 : 58, a + 45)}`, C.mark, i ? 11 : 7)).join(""); }).join("") + word(184, 520, "Stiff") + word(536, 520, "Stretchy"), "Two balloons for lungs filled by the same effort. The stiff one barely swells, and the stretchy one swells a lot."],
  "cardio:expiration": () => [at(0, 10, chest()) + arrow("M360 130 V26", C.mark, 13) + arrow("M250 560 V446", C.blood, 13) + arrow("M470 560 V446", C.blood, 13) + arrow("M74 300 H156", C.dark, 11) + arrow("M646 300 H564", C.dark, 11), "The lungs shrinking as the diaphragm rises beneath them and air flows up and out."],
  "cardio:cilia": () => [
    `<path d="M-20 130 C120 116 240 140 360 126 C480 112 600 138 740 122 V214 C600 226 480 206 360 220 C240 232 120 208 -20 222 Z" fill="#b8c777" opacity="0.92"/>` + [[120, 166, 17], [300, 172, 12], [420, 156, 20], [560, 176, 13]].map(([x, y, r]) => solid(`M${polar(x, y, r, 0)} L${polar(x, y, r * 0.8, 70)} L${polar(x, y, r * 1.1, 130)} L${polar(x, y, r * 0.8, 200)} L${polar(x, y, r, 280)} Z`, "#59626a")).join("") +
      range(6).map((i) => solid(`M${2 + i * 120} 330 h112 L${106 + i * 120} 560 H${8 + i * 120} Z`, C.lung) + ball(58 + i * 120, 472, 25, C.purple, { ry: 32 }) + range(7).map((k) => pipe(`M${14 + i * 120 + k * 15} 330 C${14 + i * 120 + k * 15} 290 ${22 + i * 120 + k * 15} 260 ${42 + i * 120 + k * 15} 234`, 7, C.flesh)).join("")).join("") + arrow("M180 70 H540", C.mark, 13),
    "A row of cells with fine hairs on top, all leaning one way and sweeping along a layer of mucus with dust in it.",
  ],
  "cardio:dead-space": () => [at(0, 40, group(0.3, solid(RIGHT, C.lung), solid(LEFT, C.lung)) + TREE.replaceAll(C.air, C.orange).replaceAll(tone(C.air, -0.32), tone(C.orange, -0.32)).replaceAll(tone(C.air, 0.45), tone(C.orange, 0.45))) + word(476, 40, "Air that stops here", { begin: true, size: 23 }), "The windpipe and its branches picked out in orange, with the lungs faded behind them."],
  "cardio:respiratory-rate": () => {
    const y = 420;
    const d = `M40 ${y} ` + range(4).map((i) => `c36 0 40 -110 76 -110 s40 110 76 110`).join(" ");
    return [lungsAt(250, 168, 1.35) + ball(556, 168, 92, "#fffdf6", { edge: 7 }) + solid("M540 40 h32 v30 h-32 Z", C.mist) + range(12).map((i) => line(`M${polar(556, 168, 68, i * 30)} L${polar(556, 168, 78, i * 30)}`, C.ink, 5)).join("") + line("M556 168 V106", C.blood, 8) + line(d, C.dark, 13) + line(d, tone(C.dark, 0.45), 4) + range(4).map((i) => word(116 + i * 152, 500, String(i + 1))).join(""), "Lungs beside a stopwatch, above a wave that rises and falls once for each breath, numbered one to four."];
  },
  "cardio:tidal-volume": () => [volumes(["tv"]), "Air in the lungs over time, with the band covered by a normal breath in and out picked out."],
  "cardio:inspiratory-reserve-volume": () => [volumes(["irv"]), "Air in the lungs over time, with the band between a normal breath in and the deepest breath in picked out."],
  "cardio:expiratory-reserve-volume": () => [volumes(["erv"]), "Air in the lungs over time, with the band between a normal breath out and the hardest breath out picked out."],
  "cardio:residual-volume": () => [volumes(["rv"]), "Air in the lungs over time, with the band that is never breathed out picked out at the bottom."],
  "cardio:vital-capacity": () => [volumes(["irv", "tv", "erv"], [TOP, LOW]), "Air in the lungs over time, with everything from the deepest breath in to the hardest breath out picked out."],
  "cardio:total-lung-capacity": () => [volumes(["irv", "tv", "erv", "rv"], [TOP, FLOOR]), "Air in the lungs over time, with every band picked out from top to bottom."],
  "cardio:functional-residual-capacity": () => [volumes(["erv", "rv"], [REST, FLOOR]), "Air in the lungs over time, with everything below the end of a normal breath out picked out."],
};
