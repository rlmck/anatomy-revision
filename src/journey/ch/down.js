// Chapter 4: an order to move, followed from the brain to the right foot. t says where on the ride each line ends.
import { down, DOWN, downAt, GAPS } from "../rides.js";
import { staged } from "../answers.js";
import { both, drop, horns, levels, relay, sides, stroke } from "../acts.js";
import { endings } from "../ridekit.js";
import { inCord, L5, MOTOR_CREST, other } from "../roads";

const ask = (q, a, right, why) => ({ q, a, right, why });
const T = DOWN, crest = (k) => other(MOTOR_CREST[Math.round(k * (MOTOR_CREST.length - 1))]);
const TOP = L5 + 0.02;
const chapter = {
  id: "down", name: "The way down", ride: true, end: DOWN.LAST, where: downAt, scene: (...a) => play(...a),
  // From, until, where, the words, and 1 to put them on the left.
  marks: [
    [9.6, 13.4, crest(0.95), "Face", 1], [10, 13.4, crest(0.55), "Hand", 1], [10.4, 13.4, crest(0.25), "Trunk", 1], [10.8, 13.4, crest(0), "Leg"],
    [23.05, 26, [0.011, 1.63, -0.014], "Thalamus"], [23.05, 26, [0.029, 1.628, 0], "Basal ganglia", 1], [25, 31, [0.0232, 1.625, -0.008], "Internal capsule", 1],
    [33, 36, [0.008, 1.606, -0.004], "Midbrain"], [36, 39, [0.006, 1.588, -0.004], "Pons"], [39.4, 42, [0.0034, 1.565, -0.0135], "Pyramid"], [44.5, 49, [0, 1.5445, -0.0268], "Crossing"],
    [49.4, 54, [-0.0075, 1.507, -0.024], "Right"], [49.4, 54, [0.0075, 1.507, -0.024], "Left", 1],
    [67.9, 69.95, inCord(TOP, 0, -1.14), "Front"], [67.9, 69.95, inCord(TOP, 0, 1.14), "Back"], [67.9, 69.95, inCord(TOP, 1.08, -0.1), "Left", 1], [67.9, 69.95, inCord(TOP, -1.08, -0.1), "Right"], [85.4, 87.4, inCord(L5 - 0.008, -0.9, -1.2), "Front root"], [90.5, 95, [-0.0633, 0.8, -0.0585], "Sciatic nerve"], [97.6, 101.4, [-0.0967, 0.4515, -0.0606], "Common fibular nerve"], [103, 107.05, [-0.118, 0.385, -0.047], "Neck of the fibula"], [109, 112.4, [-0.115, 0.34, -0.02], "Right leg", 1], [116.2, 120.3, () => endings().at(0.0001, 0.0005, 0), "Neuromuscular junction", 0, 0, () => endings().at(-0.0026, 0.0027, 0)],
    [T.PULL, 125.4, [-0.095, 0.29, 0.004], "Tibialis anterior"], [T.PULL + 0.6, 125.4, [-0.078, 0.012, 0.075], "Right foot", 1],
    [128.6, 200, [-0.017, 1.3, -0.07], "First cell", 1], [129.2, 200, [-0.072, 0.66, -0.035], "Second cell", 1], [130.2, 200, GAPS[0], "Gap"], [130.8, 200, GAPS[1], "Gap"],
  ],
  scenes: [
    { id: "start", name: "You decide to move", t0: 0, beats: [
      { t: 3, say: "You’re back beside that giant cell. And you’ve just decided to lift your right foot." },
      { t: 3.1, ask: ask("Which side of your brain are you in?", ["The left", "The right"], 0, "Each side of the brain mostly moves the opposite side of the body."), ...sides },
      { t: 7.4, say: "Its neighbours urge it on, and it fires. Hold on." },
    ] },
    { id: "gather", name: "Fibres pour in", t0: 7.4, beats: [
      { t: T.STRIP, say: "Fibres pour in from the whole strip: orders for the face, the hand, the trunk and the leg." },
      { t: T.TRACT, say: "The ones going all the way to the cord make up the **corticospinal tract**. Its cells are called **upper motor neurons|upper-motor-neuron**." },
      { t: T.GROUPS, say: "You’re squeezing between two groups of deep nerve cells. The one lit blue is busy with signals going the other way." },
      { t: T.GROUPS + 0.1, ask: ask("Nearly all feeling stops there on its way up to the cortex. What is it?", ["The cerebellum", "The thalamus", "The hypothalamus"], 1, "It’s the relay station for almost all sensory information. The purple parts around you are basal ganglia, which help you start and control movement."), ...relay },
    ] },
    { id: "capsule", name: "The narrow gap", t0: T.GROUPS + 0.1, beats: [
      { t: T.CAPSULE, say: "Down through the narrowest gap, the internal capsule. All those fibres are packed into a small space." },
      { t: T.STROKE, say: "So a small stroke here can weaken the whole of the opposite side of the body." },
    ] },
    { id: "stem", name: "Through the brainstem", t0: T.STROKE, beats: [
      { t: T.STEM, say: "Through the brainstem: first the **midbrain**, then the **pons**. The motor fibres run down the front of both." },
      { t: T.PYRAMID, say: "Now the **medulla|medulla-oblongata**. The fibres are bunched into a ridge on each side, called a pyramid." },
      { t: T.PYRAMID + 0.1, ask: ask("What’s this fibre about to do?", ["Carry on down the same side", "Cross to the other side", "Hand over to another cell"], 1, "About nine in ten of these fibres cross here, low in the medulla. It’s why a stroke on the left weakens the right arm and leg."), ...stroke },
      { t: T.CROSSED, say: "Watch the two sides weave through each other. It’s called a **decussation**." },
    ] },
    { id: "run", name: "The long run down", t0: T.CROSSED, beats: [
      { t: T.RIGHT, say: "You’ve crossed. From here down you’re on the right, the same side as the leg you’re going to." },
      { t: T.FEEL, say: "Blue and green are feelings, coming the other way." },
      { t: T.FEEL + 0.1, ask: ask("Someone injures the left side of their spinal cord in the neck. Which leg goes weak?", ["The left", "The right"], 0, "The fibres have already crossed, up in the medulla. Above the crossing it’s the opposite side, and below it, it’s the same side."), ...levels },
    ] },
    { id: "horn", name: "The end of the first cell", t0: T.FEEL + 0.1, beats: [
      { t: T.HORN, say: "Now you’re level with the nerves for the shin and foot. The fibre leaves the white matter, and heads into the grey." },
      { t: T.HORN + 0.1, ask: ask("Where does it hand over to the next cell?", ["The front horn", "The back horn", "The dorsal root ganglion"], 0, "Cells that drive muscles live in the front, or **anterior horn**. The back horn and the dorsal root ganglion deal with feeling."), ...horns },
      { t: T.DRIFT, say: "The end of the first cell lets go of its chemical, and it drifts across the gap to the second." },
      { t: T.LOWER, say: "This one is a **lower motor neuron**. Every order to move a muscle has to go through a cell like it." },
    ] },
    { id: "second", name: "On the second cell", t0: T.LOWER, beats: [
      { t: T.ROOT, say: "It fires, and you’re away again, out through the front root." },
      { t: T.ROOT + 0.1, ask: ask("Suppose only the first cell had been damaged, some weeks ago. How would this leg be?", ["Floppy, wasted and twitching", "Weak and stiff, with brisk reflexes"], 1, "That’s upper motor neuron damage. The brain normally holds reflexes back, and that control is lost. Damage to the cell you’re on now would leave the muscle floppy, wasted and twitchy."), ...both },
    ] },
    { id: "sciatic", name: "Down the sciatic nerve", t0: T.ROOT + 0.1, beats: [
      { t: T.SCIATIC, say: "This is the **sciatic nerve**, the largest in the body. It runs down the back of the thigh." },
      { t: T.SPLIT, say: "It splits in two, usually above the knee. You’re taking the **common fibular|common-fibular-nerve** branch." },
      { t: T.NECK, say: "It winds round the neck of the fibula here, just under the skin, with nothing to protect it." },
      { t: T.NECK + 0.1, ask: ask("If a tight cast squashes it here, what goes wrong?", ["The knee won’t straighten", "The heel can’t be raised", "The foot can’t be lifted"], 2, "That’s **foot drop**: the toes catch on the ground when walking, so people lift the knee high to clear them."), ...drop },
    ] },
    { id: "lift", name: "Your foot lifts", t0: T.NECK + 0.1, beats: [
      { t: T.SHIN, say: "Round to the front of the shin." },
      { t: T.TWIGS, say: "The fibre splits up, and each end meets a muscle fibre at a **neuromuscular junction**. The chemical here is always **acetylcholine**." },
      { t: T.LIFT, say: "**Tibialis anterior|tibialis-anterior** pulls, and your foot lifts." },
      { t: T.LAST, say: "At its shortest, that’s two cells and two gaps, all the way from your brain to your shin. In life, it takes a fraction of a second." },
    ] },
  ],
};
const play = staged(down, chapter.scenes);
export default chapter;
