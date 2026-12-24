import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Tick } from "../icons";
import { reduced } from "../motion";
import { pictures, Plate } from "../Plate";
import { setOf, type Viva } from "../play";
import type { Step } from "../session";

/** A choice kept on the device, and not in the progress. */
function useKept(name: string): [string, (v: string) => void] {
  const [now, set] = useState(() => {
    try {
      return localStorage.getItem(name) ?? "";
    } catch {
      return "";
    }
  });
  return [
    now,
    (v) => {
      set(v);
      try {
        if (v) localStorage.setItem(name, v);
        else localStorage.removeItem(name);
      } catch {
        // It still holds until the app is closed.
      }
    },
  ];
}
/** Whether the question is turned round to face someone sitting opposite. */
export function useFacing(): [boolean, (on: boolean) => void] {
  const [v, set] = useKept("facing");
  return [!!v, (on) => set(on ? "1" : "")];
}
/** Whether someone else is there to ask. Alone unless it's been said otherwise. */
export function usePartner(): [boolean, (on: boolean) => void] {
  const [v, set] = useKept("partner");
  return [!!v, (on) => set(on ? "1" : "")];
}

/**
 * Two people, one screen. The question is for both. The answer is on the asker's side, under a cover that's down at the
 * start of every question and can be dropped again at any moment, so the person answering never has to guard their eyes.
 *
 * Alone, the same cover hides the model answer until something has been said out loud. The follow-up has a cover of its
 * own, because it's a second question.
 */
export function VivaScreen({ app, step }: { app: App; step: Step }) {
  const v = setOf<Viva>(step.set)!;
  const card = cardById.get(v.card)!;
  const [lifted, setLifted] = useState(app.cameBack);
  const solo = !!app.run!.solo;
  const [facing] = useFacing();
  const [why, setWhy] = useState(app.cameBack);
  const [said, setSaid] = useState<number[]>([]);
  const heading = useFocus<HTMLHeadingElement>("viva");
  // The button that showed each of them has gone, so focus goes to what it showed.
  const because = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (why && !app.cameBack) because.current?.focus();
  }, [why]);
  const answer = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (lifted && !app.cameBack) answer.current?.focus({ preventScroll: true });
  }, [lifted]);
  const lift = () => {
    if (solo && lifted) return setWhy(true);
    setLifted(!lifted);
  };
  const mark = (right: boolean) => () => app.heard(right);
  const tick = (i: number) => setSaid(said.includes(i) ? said.filter((x) => x !== i) : [...said, i]);
  const letters = v.points.map((_, i) => "abcd"[i]!);
  useKeys({ " ": lift, Enter: lifted ? undefined : lift, ...(lifted && { "1": mark(false), "2": mark(true), ...Object.fromEntries(letters.map((k, i) => [k, () => tick(i)])) }) });

  return (
    <main class={`viva ${lifted ? "lifted" : ""} ${solo ? "solo" : facing ? "facing" : ""}`}>
      <section class="theirs">
        <p class="where">Answer out loud</p>
        <h1 ref={heading} tabIndex={-1}>
          {v.q}
        </h1>
      </section>
      <section class="yours-only" aria-label={solo ? "Model answer" : "For the person asking"}>
        {/* Taken off the page while it's covered, so a screen reader can't read it out either. */}
        {lifted ? (
          <div class="sheet" key="sheet">
            {!solo && (
              <button type="button" class="chip drop" onClick={lift}>
                Cover it<kbd>Space</kbd>
              </button>
            )}
            {facing && !solo && <p class="again">{v.q}</p>}
            <h2 ref={answer} tabIndex={-1}>{solo ? "Tick what you said" : "Listen for"}</h2>
            <ul class="points">
              {v.points.map((p, i) => (
                <li key={p}>
                  <button type="button" aria-pressed={said.includes(i)} onClick={() => tick(i)}>
                    <i>{said.includes(i) && <Tick />}</i>
                    <span>{p}</span>
                    <kbd>{letters[i]!.toUpperCase()}</kbd>
                  </button>
                </li>
              ))}
            </ul>
            <div class="why">
              <h2>{solo ? "Now say why" : "Then ask"}</h2>
              <p class="ask">{v.why.q}</p>
              {solo && !why ? (
                <button type="button" class="chip peep" onClick={() => setWhy(true)}>
                  Show the answer<kbd>Space</kbd>
                </button>
              ) : (
                <p ref={because} tabIndex={-1}>
                  {v.why.a}
                </p>
              )}
            </div>
            {pictures[card.id] && <Plate id={card.id} alt={`${card.term}, picked out on the body`} eager />}
          </div>
        ) : (
          <button type="button" class={`cover-up ${reduced() ? "" : "moves"}`} key="cover" onClick={lift}>
            <b>{solo ? "Say it out loud first" : "The answer is under here"}</b>
            <span>{solo ? "Then lift this, and see what you left out." : "Answering? Look away before it's lifted."}</span>
          </button>
        )}
      </section>
      <footer>
        {solo && lifted && said.length > 0 && (
          <p class="said" role="status">
            You said {said.length} of {v.points.length}
          </p>
        )}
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
