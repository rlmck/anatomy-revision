// Chapter 5: a touch and a pain, followed from the right sole to the brain. t says where on the ride each line ends.
import { GANGLION, inCord, L5 } from "../roads";
import { beside, rise, riseAt, UP } from "../rides.js";
import { staged } from "../answers.js";
import { crosses, feels, halfCut, three } from "../acts.js";

const ask = (q, a, right, why) => ({ q, a, right, why });
const T = UP, TOP = L5 + 0.02;
const at = (from, to, list) => list.map((m) => [from, to, ...m]);
const chapter = {
  id: "up", name: "The way up", ride: true, end: UP.LAST, where: riseAt, scene: (...a) => play(...a),
  marks: [
    [22.5, 28, GANGLION, "Dorsal root ganglion"], [0.8, 6, [-0.07, 0.085, 0.01], "Right foot"],
    ...at(30.8, 38.6, [[inCord(TOP, -1.08, 0), "Right"], [inCord(TOP, 1.08, 0), "Left", 1]]), ...at(30.8, 36, [[inCord(TOP, 0, -1.14), "Front"], [inCord(TOP, 0, 1.14), "Back"]]),
    ...at(39, 46.6, [[beside(-1), "Right"], [beside(1), "Left", 1]]),
    [50, 54, [0, 1.5605, -0.0205], "Crossing"], [54.6, 58.4, [0.021, 1.586, -0.012], "Left", 1], [54.6, 58.4, [-0.021, 1.586, -0.012], "Right"], [59.6, 64.5, [0.011, 1.63, -0.014], "Thalamus"], [68, 71, [0.008, 1.7, -0.045], "Foot"],
  ],
  scenes: [
    { id: "pin", name: "Barefoot on a pin", t0: 0, beats: [
      { t: T.HOVER, say: "Now the other way. Barefoot, you tread on a drawing pin." },
      { t: T.TWO, say: "Two things are about to be reported from your right foot: that something touched you, and that it hurt." },
      { t: T.TWO + 0.1, ask: ask("Which side of your brain will feel it?", ["The right", "The left"], 1, "Both roads cross over on the way. The question is where, and it isn’t the same place for both."), ...feels },
    ] },
    { id: "leg", name: "Up the leg", t0: T.TWO + 0.1, beats: [
      { t: T.OUCH, say: "Ouch. Touch is in blue, and pain is in green. In life touch gets there first, but here they’ll keep level." },
      { t: T.LEG, say: "Each fibre is a single cell, all the way from your foot to your spine. The longest can be over a metre." },
      { t: T.GANGLION, say: "This swelling is the **dorsal root ganglion**. It’s where these cells keep their bodies, off to the side." },
    ] },
    { id: "split", name: "Into the cord", t0: T.GANGLION, beats: [
      { t: T.ROOT, say: "In through the back root, on the right. One of these two is about to cross to the left." },
      { t: T.ROOT + 0.1, ask: ask("Which one crosses now?", ["Pain, in green", "Touch, in blue"], 0, "Pain hands over to a second cell in the back horn, and that one crosses close to where the signal came in."), ...crosses },
      { t: T.COLUMN, say: "Touch goes straight into the columns at the back, on the same side." },
    ] },
    { id: "climb", name: "Up the cord", t0: T.COLUMN, beats: [
      { t: T.BLUE, say: "Blue runs in the **dorsal columns**, still on the right. They carry fine touch, vibration and position." },
      { t: T.GREEN, say: "Green runs in the **spinothalamic tract**, now on the left. It carries pain and temperature." },
      { t: T.GREEN + 0.1, ask: ask("Damage to the right half of the cord up here would take away pain from which leg?", ["The right", "The left"], 1, "The left leg’s pain had already crossed to the right. Fine touch would go from the right leg. It’s one of the oddest and most useful facts about the cord."), ...halfCut },
    ] },
    { id: "swap", name: "The other crossing", t0: T.GREEN + 0.1, beats: [
      { t: T.MEDULLA, say: "In the **medulla|medulla-oblongata**, touch hands over to its second cell, and now it crosses too." },
      { t: T.SIDE, say: "From here up, they’re both on the side that will feel them." },
      { t: T.THALAMUS, say: "Both stop at the **thalamus**, where another cell takes over." },
      { t: T.THALAMUS + 0.1, ask: ask("How many nerve cells, one after another, has each signal used by the time it reaches the cortex?", ["Two", "Three", "Five"], 1, "One from the skin to the cord or medulla, one from there to the thalamus, and one from the thalamus to the cortex."), ...three },
    ] },
    { id: "felt", name: "Now you feel it", t0: T.THALAMUS + 0.1, beats: [
      { t: T.STRIP, say: "They arrive in the sensory strip, in the part for the foot. Only now do you know what happened, and where." },
      { t: T.LAST, say: "But your leg had already started to pull away. The spinal cord doesn’t wait to be told." },
    ] },
  ],
};
const play = staged(rise, chapter.scenes);
export default chapter;
