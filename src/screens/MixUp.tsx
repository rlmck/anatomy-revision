import { useState } from "preact/hooks";
import type { App } from "../app";
import type { Card } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Tick } from "../icons";
import { facing } from "../mixups";
import { pictures, Plate } from "../Plate";
import type { Step } from "../session";
import { lower } from "../words";

/** Two things that are easily confused, side by side with the difference that matters. Then a clue: which one is it? */
export function MixUpScreen({ app, step }: { app: App; step: Step }) {
  const { a, b, t, clues } = facing(step.pair)!;
  const picked = step.picked;
  const [asking, setAsking] = useState(!step.teach || !!picked || app.cameBack);
  const heading = useFocus<HTMLHeadingElement>(asking);
  const ask = () => setAsking(true);
  const next = () => app.next();
  const choose = (c: Card) => () => app.choose(c.id);
  useKeys(picked ? { Enter: next, " ": next } : asking ? { "1": choose(a), "2": choose(b), ArrowLeft: choose(a), ArrowRight: choose(b) } : { Enter: ask, " ": ask });
  const right = step.id === a.id ? a : b;
  const last = app.run!.pos + 1 === app.run!.steps.length;
  const drawn = !!pictures[a.id] && !!pictures[b.id];

  const beside = (
    <div class={`beside ${drawn ? "drawn" : ""}`} data-give={drawn ? 80 : undefined}>
      {[a, b].map((c) => (
        <section key={c.id} class={picked ? (c === right ? "is-right" : "is-other") : ""}>
          {drawn && <Plate id={c.id} alt={`${c.term}, picked out on the body`} eager />}
          <div>
            <h2>{c.term}</h2>
            {c.full && <p class="full">{c.full}</p>}
            <p>{c.definition}.</p>
          </div>
        </section>
      ))}
    </div>
  );

  if (!asking)
    return (
      <main class="mix-up teach">
        <p class="where">Easily mixed up</p>
        <h1 ref={heading} tabIndex={-1}>
          {a.term} or {lower(b.term)}?
        </h1>
        {beside}
        {t && (
          <div class="differs">
            <h2>The difference</h2>
            <p>{t}</p>
          </div>
        )}
        <footer>
          <button type="button" class="btn" onClick={ask}>
            Cover them and ask me<kbd>Space</kbd>
          </button>
        </footer>
      </main>
    );

  return (
    <main class={`mix-up ask-which ${picked ? "answered" : ""}`}>
      <div class="clue">
        <p class="where">Which one is it?</p>
        <h1 ref={heading} tabIndex={-1} class="def">
          {clues[right === a ? 0 : 1][step.clue ?? 0]}
        </h1>
      </div>
      <div class="which" role="group" aria-label="Answers">
        {[a, b].map((c, i) => {
          const state = !picked ? "" : c === right ? "is-right" : c.id === picked ? "is-wrong" : "is-other";
          return (
            <button type="button" key={c.id} class={state} disabled={!!picked} onClick={choose(c)}>
              <kbd>{i + 1}</kbd>
              <span>
                {c.term}
                {state === "is-right" && <span class="sr"> (right answer)</span>}
                {state === "is-wrong" && <span class="sr"> (your answer)</span>}
              </span>
              {state === "is-right" && <Tick />}
              {state === "is-wrong" && <Cross />}
            </button>
          );
        })}
      </div>
      <div class="verdict" role="status">
        {picked && (
          <>
            <h2 class={step.right ? "yes" : "no"}>
              {step.right ? <Tick /> : <Cross />}
              {step.right ? "That's it" : `It's ${lower(right.term)}`}
            </h2>
            {t && <p>{t}</p>}
          </>
        )}
      </div>
      {picked && !step.right && beside}
      {picked && (
        <footer>
          <button type="button" class="btn" onClick={next}>
            {last ? "Finish" : "Next"}
            <kbd>Enter</kbd>
          </button>
        </footer>
      )}
    </main>
  );
}
