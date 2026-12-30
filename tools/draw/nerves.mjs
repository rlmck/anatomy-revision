import { arrow, at, ball, C, dice, group, inside, line, loop, pipe, polar, range, ring, show, solid, tone, word } from "./kit.mjs";

/* ---------- a nerve cell ---------- */
const AXON = "M196 206 C300 262 332 92 446 142 C570 200 462 372 556 432";
const BRANCHES = ["M126 150 C104 116 92 96 56 84 M104 116 C104 88 110 72 96 44", "M112 184 C72 184 52 172 22 188 M66 180 C52 200 40 210 30 236", "M124 222 C104 256 82 272 76 316 M97 260 C74 270 62 276 40 280", "M162 142 C172 104 190 88 220 74 M178 104 C170 80 172 62 164 40", "M152 236 C160 272 150 292 162 326"];
const SOMA = "M108 176 C108 140 136 122 164 126 C194 130 204 152 208 178 C212 192 214 196 232 210 C216 224 196 222 184 230 C160 246 108 232 108 176 Z";
const ENDS = ["M556 432 C580 444 604 436 634 446", "M556 432 C572 462 592 478 624 500", "M556 432 C556 470 552 496 566 536", "M556 432 C536 466 514 482 500 514"];
const TIPS = [[640, 448], [630, 506], [568, 544], [496, 520]];
const nerveCell = (on) => {
  const f = (k) => show(on === "all" || on.includes(k), parts[k]);
  const parts = {
    dendrite: BRANCHES.map((d) => pipe(d, 13, C.nerve)).join(""),
    axon: pipe(AXON, 15, C.nerve),
    ends: ENDS.map((d) => pipe(d, 11, C.nerve)).join("") + TIPS.map(([x, y]) => ball(x, y, 16, C.nerve)).join(""),
    soma: solid(SOMA, C.nerve) + ball(154, 180, 22, C.purple) + `<circle cx="150" cy="176" r="6" fill="${tone(C.purple, -0.4)}"/>`,
    myelin: pipe(AXON, 44, C.sheath, { dash: "9.5 9.2 9.5 9.2 9.5 9.2 9.5 9.2 9.5 100", cap: "round" }).replace(/pathLength="100"/g, 'pathLength="100" stroke-dashoffset="-9"'),
  };
  return f("dendrite") + f("axon") + f("ends") + f("soma") + f("myelin");
};
/** Where the gaps in the myelin come along the axon, as a share of its length. */
const GAPS = [[321, 173], [423, 135], [503, 207], [512, 320]];
const spark = (x, y, r = 22) => `<path d="${range(16).map((i) => `${i ? "L" : "M"}${polar(x, y, i % 2 ? r * 0.45 : r, i * 22.5)}`).join(" ")} Z" fill="#fff4b8" stroke="${C.orange}" stroke-width="4"/>`;

/* ---------- where one cell meets the next ---------- */
const BULB = "M284 -20 V84 C284 128 156 130 148 218 C142 290 220 302 360 302 C500 302 578 290 572 218 C564 130 436 128 436 84 V-20 Z";
const sacs = [[226, 212], [284, 188], [344, 214], [404, 182], [468, 212], [312, 252], [520, 236], [436, 246]];
const junction = (on, muscle) => {
  const r = dice(7);
  const all = on === "all";
  const c = muscle ? C.green : C.mark;
  const drops = (x, y, k = 5, s = 16) => range(k).map(() => `<circle cx="${(x + (r() - 0.5) * s * 2).toFixed(1)}" cy="${(y + (r() - 0.5) * s * 1.6).toFixed(1)}" r="5" fill="${c}"/>`).join("");
  const far = muscle ? "M-20 380 C60 380 100 366 146 366 C200 366 180 420 206 420 C232 420 218 366 250 366 C284 366 266 420 294 420 C322 420 306 366 340 366 C372 366 356 420 384 420 C412 420 396 366 430 366 C462 366 446 420 474 420 C504 420 500 366 560 366 C610 366 660 380 740 380 V620 H-20 Z" : "M-20 372 C120 356 600 356 740 372 V460 C600 480 500 476 452 520 V620 H268 V520 C220 476 120 480 -20 460 Z";
  const doors = (muscle ? [160, 262, 352, 442, 560] : range(7).map((i) => 160 + i * 66)).map((x) => solid(`M${x - 15} ${muscle ? 354 : 346} v34 h9 v-24 h12 v24 h9 v-34 Z`, C.purple, { edge: 2 })).join("");
  return (
    show(all || on === "gap", solid(far, muscle ? C.muscle : C.nerve), muscle ? range(9).map((i) => line(`M${40 + i * 82} 452 V610`, tone(C.muscle, -0.3), 12, 'opacity="0.55"')).join("") : "", muscle ? "" : doors) +
    (muscle ? group(all || on === "chemical" ? 1 : 0.45, doors) : on === "chemical" ? doors : "") +
    show(all || on === "gap", solid(BULB, C.nerve), ball(360, 128, 38, C.orange, { ry: 17, turn: 20 }), line("M334 118 q8 18 14 4 q8 18 16 6 q8 18 20 10", tone(C.orange, -0.4), 4)) +
    show(all || on === "chemical", sacs.map(([x, y]) => ball(x, y, 25, C.white) + drops(x, y, 5, 10)).join("")) +
    (on === "gap" ? `<rect x="96" y="308" width="528" height="42" rx="21" fill="${C.fluid}" opacity="0.85"/>` : range(6).map((i) => drops(188 + i * 70, 328, 4, 22)).join(""))
  );
};

/* ---------- one impulse, as a trace ---------- */
const VOLTS = { rest: "M70 416 H222", up: "M222 416 C250 414 262 396 272 372 L326 122 Q334 98 342 122", down: "M342 122 L408 416", dip: "M408 416 C420 470 452 468 488 446 C520 424 548 416 660 416" };
const trace = (on, words = "") =>
  line("M70 210 H660", C.mist, 3, 'stroke-dasharray="4 12"') + line("M70 368 H660", C.orange, 3, 'stroke-dasharray="4 12"') +
  Object.entries(VOLTS).map(([k, d]) => (on === "all" || on === k ? line(d, C.nerve, 19) + line(d, tone(C.nerve, -0.4), 19, 'opacity="0.25"') + line(d, C.nerve, 13) : line(d, C.mist, 8, 'opacity="0.7"'))).join("") + words;
const ions = (c, x, y, way) => range(3).map((i) => ball(x + (i - 1) * 40, y + Math.abs(i - 1) * 12, 13, c)).join("") + arrow(way > 0 ? `M${x} ${y + 26} V${y + 74}` : `M${x} ${y - 26} V${y - 74}`, c, 8);

/* ---------- cells that look after nerve cells ---------- */
const star = (x, y, r, k, c, seed) => {
  const q = dice(seed);
  return range(k).map((i) => {
    const a = (i * 360) / k + q() * 14;
    const [x1, y1] = polar(x, y, r, a);
    const [x2, y2] = polar(x, y, r * 0.62, a);
    const [x3, y3] = polar(x, y, r * 0.95, a + 20);
    return pipe(`M${x} ${y} L${x1} ${y1} M${x2} ${y2} L${x3} ${y3}`, 11, c);
  }).join("") + ball(x, y, r * 0.3, c) + ball(x, y, r * 0.14, C.purple);
};
const small = (x, y, turn) => at(x, y, ball(0, 0, 38, C.sheath, { ry: 17 }) + ball(2, 0, 12, C.purple, { ry: 8 }), `rotate(${turn})`);
const bigBody = (x, y, r) => ball(x, y, r, C.nerve) + ball(x - 4, y, r * 0.36, C.purple) + `<circle cx="${x - 8}" cy="${y - 4}" r="${r * 0.11}" fill="${tone(C.purple, -0.4)}"/>`;
const wrapped = (y) => pipe(`M-20 ${y} H740`, 16, C.nerve) + [150, 390, 630].map((x) => pipe(`M${x - 66} ${y} H${x + 66}`, 50, C.sheath)).join("");

export { AXON, junction, nerveCell, spark, star, trace, VOLTS };

export default {
  "neuro:neuron": () => [nerveCell("all"), "A whole nerve cell: branches at one end, a round body, and one long fibre that splits at its tip."],
  "neuro:dendrite": () => [nerveCell(["dendrite"]) + arrow("M40 66 C84 80 100 96 122 134") + arrow("M24 206 C60 190 80 190 106 188"), "A nerve cell with its branches picked out, and arrows running in along them to the cell's body."],
  "neuro:axon": () => [nerveCell(["axon", "ends"]) + arrow("M250 262 C330 250 350 176 424 186 C486 196 452 330 494 396"), "A nerve cell with its one long fibre picked out, and an arrow running away from the cell's body."],
  "neuro:myelin": () => [nerveCell(["myelin"]), "A nerve cell with the pale wrapping round its long fibre picked out."],
  "neuro:cell-body": () => [nerveCell(["soma"]), "A nerve cell with its round body picked out, and the nucleus inside it."],
  "neuro:axon-hillock": () => [nerveCell(["soma", "axon"]) + ring(214, 208, 34), "A nerve cell with a ring round the cone where the long fibre leaves the body."],
  "neuro:axon-terminal": () => [nerveCell(["ends"]) + ring(572, 484, 104, C.mark, 92), "A nerve cell with the branched far end of its long fibre picked out."],
  "neuro:node-of-ranvier": () => {
    const y = 300;
    return [pipe(`M-20 ${y} H740`, 62, C.nerve) + solid(`M-20 ${y - 92} H224 C286 ${y - 92} 300 ${y - 62} 306 ${y - 31} V${y + 31} C300 ${y + 62} 286 ${y + 92} 224 ${y + 92} H-20 Z M740 ${y - 92} H496 C434 ${y - 92} 420 ${y - 62} 414 ${y - 31} V${y + 31} C420 ${y + 62} 434 ${y + 92} 496 ${y + 92} H740 Z`, C.sheath) + range(3).map((i) => line(`M-20 ${y - 76 + i * 15} H${226 + i * 22} M740 ${y - 76 + i * 15} H${494 - i * 22} M-20 ${y + 76 - i * 15} H${226 + i * 22} M740 ${y + 76 - i * 15} H${494 - i * 22}`, tone(C.sheath, -0.3), 2.5)).join("") + ring(360, y, 74, C.mark, 118), "A close-up of a nerve fibre, with a ring round the bare gap between two lengths of its wrapping."];
  },
  "neuro:saltatory-conduction": () => [group(0.75, nerveCell(["axon", "myelin"])) + range(3).map((i) => { const [a, b] = [GAPS[i], GAPS[i + 1]]; const out = [[0, -84], [96, -30], [100, 0]][i]; return arrow(`M${a[0] + out[0] * 0.3} ${a[1] + out[1] * 0.36} Q${(a[0] + b[0]) / 2 + out[0]} ${(a[1] + b[1]) / 2 + out[1]} ${b[0] + out[0] * 0.36} ${b[1] + out[1] * 0.36}`, C.orange, 9); }).join("") + GAPS.map(([x, y]) => spark(x, y)).join(""), "A signal leaping from one gap in a nerve fibre's wrapping to the next."],
  "neuro:synapse": () => [junction("all"), "The rounded end of one nerve cell close to the next. Chemicals cross the gap between them."],
  "neuro:synaptic-cleft": () => [junction("gap"), "The narrow gap between the end of one nerve cell and the start of the next, picked out in blue."],
  "neuro:neurotransmitter": () => [junction("chemical"), "Tiny sacs in the end of a nerve cell letting go of a chemical, which crosses to the next cell."],
  "neuro:neuromuscular-junction": () => [junction("all", true), "The end of a nerve fibre sitting on a striped muscle fibre, with a chemical crossing between them."],
  "neuro:acetylcholine": () => [junction("chemical", true), "Green dots of a chemical leaving the end of a nerve fibre and landing on receptors on a muscle fibre."],
  "neuro:action-potential": () => [trace("all") + spark(334, 92, 30), "The voltage inside a nerve cell over time: flat, a sudden tall spike, a small dip, then flat again."],
  "neuro:resting-membrane-potential": () => [trace("rest", word(70, 470, "−70 mV", { begin: true })), "The voltage inside a nerve cell over time, with the flat part before the spike picked out at about minus 70 millivolts."],
  "neuro:depolarisation": () => [trace("up", ions(C.blood, 176, 150, 1) + word(176, 270, "Sodium in", { size: 23 })), "The voltage inside a nerve cell over time, with the steep climb picked out as sodium comes in."],
  "neuro:repolarisation": () => [trace("down", ions(C.dark, 520, 236, -1) + word(520, 286, "Potassium out", { size: 23 })), "The voltage inside a nerve cell over time, with the steep fall picked out as potassium goes out."],
  "neuro:hyperpolarisation": () => [trace("dip") + arrow("M452 330 V424"), "The voltage inside a nerve cell over time, with the dip just after the spike picked out."],
  "neuro:schwann-cell": () => {
    const spiral = range(150).map((i) => { const a = i * 9; return `${i ? "L" : "M"}${polar(360, 292, 74 + i * 0.8, a)}`; }).join(" ");
    return [`<circle cx="360" cy="292" r="200" fill="${tone(C.sheath, 0.35)}" stroke="${tone(C.sheath, -0.35)}" stroke-width="3"/>` + line(spiral, tone(C.sheath, -0.15), 15) + line(spiral, tone(C.sheath, 0.3), 9) + ball(360, 292, 66, C.nerve) + range(9).map((i) => { const [x, y] = polar(360, 292, i ? 36 : 0, i * 45); return `<circle cx="${x}" cy="${y}" r="7" fill="${tone(C.nerve, -0.35)}"/>`; }).join("") + solid("M508 404 C560 350 584 372 588 424 C590 486 540 522 484 512 C462 500 480 440 508 404 Z", C.sheath) + ball(532, 448, 34, C.purple, { ry: 24, turn: -50 }), "A nerve fibre cut across. One cell is wound round it again and again, with its nucleus in the outermost turn."];
  },
  "neuro:oligodendrocyte": () => [
    [90, 300, 510].map((y) => pipe(`M-20 ${y} H740`, 16, C.nerve)).join("") + pipe("M360 200 C300 160 230 150 200 104 M360 200 C430 160 500 150 530 104 M350 220 C280 240 220 260 170 290 M370 230 C440 250 500 262 560 290 M350 240 C330 350 270 420 220 490 M372 240 C400 350 460 420 510 490", 14, C.green) + [[190, 90], [540, 90], [160, 300], [570, 300], [210, 510], [520, 510]].map(([x, y]) => pipe(`M${x - 66} ${y} H${x + 66}`, 50, C.sheath)).join("") + ball(360, 212, 52, C.green) + ball(360, 212, 24, C.purple),
    "One cell with several arms. Each arm ends in a length of wrapping on a different nerve fibre.",
  ],
  "neuro:astrocyte": () => [pipe("M650 -20 C610 180 620 420 660 620", 88, C.blood) + star(320, 300, 240, 11, C.green, 5) + pipe("M320 300 C420 280 500 250 580 236 M320 300 C430 340 520 370 592 372", 15, C.green) + solid("M566 196 C596 200 604 226 600 274 C584 282 562 262 560 236 Z M576 330 C606 336 612 366 608 412 C592 418 572 398 570 372 Z", C.green), "A star-shaped cell with many arms. Two of them end in feet on a small blood vessel."],
  "neuro:glial-cell": () => [group(0.42, pipe("M360 300 C420 200 400 120 460 40 M360 300 C250 260 200 170 120 150 M360 300 C300 400 220 430 190 530 M360 300 C480 330 560 330 740 300", 17, C.nerve), bigBody(360, 300, 74)) + star(170, 330, 92, 8, C.green, 3) + star(540, 150, 88, 8, C.green, 9) + pipe("M470 440 C500 400 520 360 540 326 M470 440 C540 420 590 390 640 318", 11, C.green) + pipe("M500 325 H566", 42, C.sheath) + pipe("M624 316 H700", 42, C.sheath) + ball(470, 446, 34, C.green) + ball(470, 446, 15, C.purple) + star(330, 510, 66, 7, C.green, 13) + star(290, 90, 66, 7, C.green, 21), "Support cells in green and blue round a faded nerve cell. Some are star shaped, and one wraps the nerve fibre."],
  "neuro:satellite-cell": () => [pipe("M360 420 C360 500 370 560 350 640", 18, C.nerve) + bigBody(360, 280, 142) + range(9).map((i) => { const a = 118 + i * 38; const [x, y] = polar(360, 280, 168, a); return a < 440 ? small(x, y, a + 90) : ""; }).join(""), "One large nerve cell body with a ring of small flat cells wrapped closely round it."],
  "neuro:ganglion": () => {
    const spots = [[300, 210], [390, 190], [470, 236], [262, 290], [350, 290], [438, 316], [310, 372], [396, 394], [500, 320]];
    return [pipe("M-20 300 H740", 74, tone(C.nerve, 0.35)) + solid("M150 300 C190 262 220 130 380 124 C540 130 540 262 586 300 C540 352 540 470 380 474 C220 470 200 340 150 300 Z", tone(C.nerve, 0.35)) + spots.map(([x, y], i) => pipe(`M${x} ${y} Q${x - 60} ${300 + (i - 4) * 5} 120 ${300 + (i - 4) * 6} M${x} ${y} Q${x + 60} ${300 + (i - 4) * 5} 610 ${300 + (i - 4) * 6}`, 5, C.nerve)).join("") + spots.map(([x, y]) => bigBody(x, y, 33)).join(""), "A swelling on a nerve, opened to show a cluster of nerve cell bodies inside."];
  },
  "neuro:tract": () => {
    const rows = [[250, 170], [330, 140], [410, 150], [480, 200], [500, 280], [470, 360], [400, 410], [320, 416], [246, 374], [212, 300], [222, 226], [300, 214], [380, 220], [430, 280], [390, 340], [310, 346], [270, 284], [346, 280]];
    return [rows.map(([x, y]) => [x * 0.62 + 330, y * 0.9 + 30]).sort((a, b) => a[1] - b[1]).map(([x, y]) => pipe(`M-20 ${y + 60} C200 ${y + 50} 300 ${y - 10} ${x} ${y}`, 38, C.sheath) + ball(x, y, 17, C.sheath, { ry: 21 }) + ball(x, y, 8, C.nerve, { ry: 10 })).join(""), "Many long nerve fibres running side by side in a bundle, cut across at one end."];
  },
};
