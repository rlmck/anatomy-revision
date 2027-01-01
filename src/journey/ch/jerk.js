// Chapter 7: the knee jerk. t says where in it each line ends.
import { HOLDSCUT, jerk, JERK, NERVECUT, tapped } from "../rides.js";
import { CUT } from "../bench.js";
import { reflex } from "../sets.js";
import { heard, posed, reached, SENSOR, TENDON } from "../extras.js";
import { tall, w } from "../stage.js";
import { along, inCord, kick, stretch } from "../roads";
import { tapIt } from "../toys.js";

const ask = (q, a, right, why) => ({ q, a, right, why });
let K = 0, AGE = 0; const see = (t, dt, live, st) => { K = st.k; AGE = st.age; return st.b?.near ? reflex(st) : jerk(t, live, st); };
/** A name that's there for part of a line only. */
const on = (p, name, flip, a = 0, b = 2) => [() => p(), name, flip, () => K >= a && K < b];
/** A name on the shin, from when one word is said until another. */
const at = (word, name, till) => [() => posed([-0.08, 0.3, 0.02]), name, 1, (st) => reached(st, word) > 0.2 && (!till || reached(st, till) < -0.3)];
/** A name that sits out in the dark, with a line to its place. */
const out = (p, name, flip, a, at, b = 2, wide) => [() => p(), name, flip, () => K >= a && K < b, () => inCord(CUT, ...(tall() ? at : wide ?? [at[0], Math.sign(at[1]) * 1.24]))];
const quick = (dt, st) => { K = st.tap === undefined ? 0 : 1; return tapped(dt, st); };
const LOOP = () => w.bench.loop;
export default {
  id: "jerk", name: "The knee jerk", ride: true, end: JERK.LAST, scene: see,
  scenes: [
    { id: "tap", name: "A tap below the kneecap", t0: 0, beats: [
      { t: 0.5, self: 0.5, see: quick, hold: 0.6, say: "A leg hangs loose. Tap just below the kneecap, and the foot swings up before you could have thought about it." },
      { t: 0.5, see: quick, say: "Go on, tap it.", toy: tapIt, tags: [on(() => posed(TENDON), "Just here", 0, 0, 0.5)] },
      { t: 1.9, from: 0.5, move: 1.6, say: "Now slowly. The tap tugs on the quadriceps, and makes it a little longer.", tags: [on(() => posed([-0.085, 0.5, 0.03]), "Quadriceps", 1, 0, 0.66)] },
      { t: 2.9, say: "Sensors inside the muscle notice at once. They’re called **muscle spindles|muscle-spindle**.", tags: [on(() => posed([SENSOR[0], SENSOR[1] + 0.004, SENSOR[2] + 0.003]), "Muscle spindle", 0, 0.3)] },
      { t: 8.6, say: "Off goes the news, up the nerve to the spinal cord." },
    ] },
    { id: "synapse", name: "Straight across", t0: 8.6, beats: [
      { t: 9.3, near: 1, move: 2.6, say: "It comes in at the back of the cord, and lands directly on the cell that works the same muscle. There’s just one gap to cross in the cord.", tags: [out(() => LOOP().in[30], "In, from the muscle", 0, 0.12, [-0.5, 1.35], 2, [-1.5, 0.1]), out(() => LOOP().cell, "Cell for the quadriceps", 0, 0.4, [-0.1, -1.75], 0.7), out(() => LOOP().gap, "One gap", 0, 0.72, [-0.3, -1.75])] },
      { t: 9.3, near: 1, hush: 1, hold: 0.8, say: "At the same moment an **interneuron**, in purple, quietens the hamstrings, so that they don’t fight the kick.", tags: [out(() => LOOP().mid, "Interneuron", 1, 0.1, [0.1, -1.5]), out(() => LOOP().rest[26], "To the hamstrings", 0, 0.4, [-0.35, -1.9])] },
      { t: 19, move: 2.4, say: "Straight back down comes the order, and the leg kicks." },
      { t: 19, news: 1, ask: ask("Where was your brain in all this?", ["It gave the order to kick", "It found out afterwards"], 1, "The whole loop runs through the spinal cord. The brain isn’t left out altogether, though: it can turn the response up or down.") },
    ] },
    { id: "kick", name: "What it tells you", t0: 19, beats: [
      { t: 19, parts: 1, say: "A normal kick means every part of the loop works: the sensors, the nerves, the cord at L3 and L4, and the muscle.", tags: [on(() => posed([SENSOR[0], SENSOR[1] - 0.05, SENSOR[2]]), "Sensors", 0, 0.3, 0.46), on(() => posed(along(stretch, 0.3)), "Nerves", 0, 0.45, 0.58), on(() => kick.pts[0], "Cord, L3 and L4", 0, 0.57, 0.82), on(() => posed([-0.1, 0.62, 0.03]), "Quadriceps", 0, 0.81)] },
      { t: 19, tell: 1, hold: 1, say: "No kick can mean a break in the loop. Too big a kick can mean trouble higher up. But healthy people vary, so always compare both sides.", tags: [on(() => posed([-0.08, 0.3, 0.02]), "No kick", 1, 0.1, 0.27), on(() => posed([-0.08, 0.3, 0.02]), "Too big", 1, 0.33, 0.53), at("healthy people", "Small, but normal", "compare"), at("compare", "Bigger, and normal too")] },
      { t: 19, head: 1, ask: ask("Someone’s right knee jerk is far too brisk. The left is normal. Where might the problem be?", ["The nerve to the right quadriceps", "The brain, or the cord above L3"], 1, "Brisk means the loop itself is working, but it’s lost the control that comes down from above. Damage to the nerve would make the reflex smaller, or take it away."), tags: [[HOLDSCUT, "Control, cut", 1, (st) => st.since > 1 && heard(st, "Damage to") < -0.5], [NERVECUT, "Nerve, cut", 0, (st) => heard(st, "Damage to") > 0.2]] },
    ] },
  ],
};
