import { useState } from "preact/hooks";
import type { App } from "../app";
import { cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Tick } from "../icons";
import { reduced } from "../motion";
import { pictures, Plate } from "../Plate";
import { setOf, type Viva } from "../play";
import type { Step } from "../session";

const FACING = "facing";
/** Whether the question is turned round to face someone sitting opposite. Kept on the device. */
export function useFacing(): [boolean, (on: boolean) => void] {
  const [on, set] = useState(() => {
    try {
      return !!localStorage.getItem(FACING);
    } catch {
      return false;
    }
  });
  return [
    on,
    (v) => {
      set(v);
      try {
        if (v) localStorage.setItem(FACING, "1");
        else localStorage.removeItem(FACING);
      } catch {
        // It still holds until the app is closed.
      }
    },
  ];
}

/**
 * Two people, one screen. The question is for both. The answer is on the asker's side, under a cover that's down at the
 * start of every question and can be dropped again at any moment, so the person answering never has to guard their eyes.
 */
export function VivaScreen({ app, step }: { app: App; step: Step }) {
  const v = setOf<Viva>(step.set)!;
  const card = cardById.get(v.card)!;
  const [lifted, setLifted] = useState(app.cameBack);
  const [facing] = useFacing();
  const [said, setSaid] = useState<number[]>([]);
  const heading = useFocus<HTMLHeadingElement>("viva");
  const lift = () => setLifted(!lifted);
  const mark = (right: boolean) => () => app.heard(right);
  useKeys({ " ": lift, Enter: lifted ? undefined : lift, ...(lifted && { "1": mark(false), "2": mark(true) }) });
  const tick = (i: number) => setSaid(said.includes(i) ? said.filter((x) => x !== i) : [...said, i]);

  return (
    <main class={`viva ${lifted ? "lifted" : ""} ${facing ? "facing" : ""}`}>
      <section class="theirs">
        <p class="where">Answer out loud</p>
        <h1 ref={heading} tabIndex={-1}>
          {v.q}
        </h1>
      </section>
      <section class="yours-only" aria-label="For the person asking">
        {/* Taken off the page while it's covered, so a screen reader can't read it out either. */}
        {lifted ? (
          <div class="sheet" key="sheet">
            <button type="button" class="chip drop" onClick={lift}>
              Cover it<kbd>Space</kbd>
            </button>
            {facing && <p class="again">{v.q}</p>}
            <h2>Listen for</h2>
            <ul class="points">
              {v.points.map((p, i) => (
                <li key={p}>
                  <button type="button" aria-pressed={said.includes(i)} onClick={() => tick(i)}>
                    <i>{said.includes(i) && <Tick />}</i>
                    <span>{p}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div class="why">
              <h2>Then ask</h2>
              <p class="ask">{v.why.q}</p>
              <p>{v.why.a}</p>
            </div>
            {pictures[card.id] && <Plate id={card.id} alt={`${card.term}, picked out on the body`} eager />}
          </div>
        ) : (
          <button type="button" class={`cover-up ${reduced() ? "" : "moves"}`} key="cover" onClick={lift}>
            <b>The answer is under here</b>
            <span>Answering? Look away before it's lifted.</span>
          </button>
        )}
      </section>
      <footer>
        {lifted ? (
          <div class="rate">
            <button type="button" class="no" onClick={mark(false)}>
              <Cross />
              Not yet<kbd>1</kbd>
            </button>
            <button type="button" class="yes" onClick={mark(true)}>
              <Tick />
              Got it<kbd>2</kbd>
            </button>
          </div>
        ) : (
          <button type="button" class="btn" onClick={lift}>
            Lift the cover<kbd>Space</kbd>
          </button>
        )}
      </footer>
    </main>
  );
}
