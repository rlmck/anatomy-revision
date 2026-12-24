import type { App, Screen } from "../app";
import { Next } from "../icons";
import { Plate } from "../Plate";

/** Where the front of the spine runs in its picture, from the top down, as a share of the width. */
const CURVE = [0.7, 0.68, 0.5, 0.42, 0.46, 0.6, 0.76, 0.84, 0.76, 0.4, 0.22];
/** The bones start and stop a little inside the picture. */
const [TOP, FOOT] = [1.5, 98.5];

/** How much of everything in the app has been done: a spine that fills with colour from the bottom up. */
export function WholeApp({ app }: { app: App }) {
  const { percent, cards, cases, games, mixups, conditions } = app.whole;
  const y = FOOT - (percent / 100) * (FOOT - TOP);
  const at = Math.min(9.999, y / 10);
  const i = Math.floor(at);
  const x = 100 * (CURVE[i]! + (CURVE[i + 1]! - CURVE[i]!) * (at - i));
  const rows: [name: string, count: { done: number; all: number }, did: string, to: Screen][] = [
    ["Cards", cards, "met", "practise"],
    ["Cases", cases, "done", "cases"],
    ["Games", games, "played", "games"],
    ["Mix-ups", mixups, "seen", "practise"],
    ["Conditions", conditions, "read", "conditions"],
  ];
  return (
    <section class="whole-app" aria-label="The whole app">
      <div class="spine" aria-hidden="true">
        <Plate id="whole-spine" alt="" eager />
        <span class="filled" style={{ "--empty": `${percent ? y : 100}%` }}>
          <Plate id="whole-spine" alt="" eager />
        </span>
        {/* From the number to how far up the colour has come. */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points={`145,11 128,11 128,${y} ${x},${y}`} />
        </svg>
        <i style={{ left: `${x}%`, top: `${y}%` }} />
      </div>
      <h1>
        <b>{percent}%</b> of the whole app done
      </h1>
      <ul>
        {rows.map(([name, n, did, to]) => (
          <li key={name}>
            <button type="button" onClick={() => app.go(to)}>
              <b>{name}</b>
              <span>
                {n.done} of {n.all} {did}
                {n === cards && cards.learnt > 0 && `, ${cards.learnt} learnt`}
              </span>
              <Next />
            </button>
          </li>
        ))}
      </ul>
      <p class="lede">A card counts half when you've met it, and in full once it's learnt. The rest counts once it's done on this device.</p>
    </section>
  );
}
