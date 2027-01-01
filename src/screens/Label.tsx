import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { structureById } from "../atlas/structures";
import { type Card, cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Tick } from "../icons";
import { NOTES, SCENES } from "../label";
import type { Step } from "../session";
import { lower } from "../words";
import { FlagButton } from "./Session";
import { NumbersButton, Spot, useSpots } from "./Spot";

export const nameOf = (id: string) => cardById.get(id)?.term ?? structureById.get(id)?.name ?? "";

/** How long a hint stays lit, with the time it takes to come up. */
const HINT = 2400;

/** Name what the pointer shows, or tap what's named. The picture is the question, so nothing around it says what it is. */
export function LabelIt({ app, card, step }: { app: App; card: Card; step: Step }) {
  const scene = step.scene!;
  const picked = step.picked;
  const tap = step.how === "tap";
  const heading = useFocus<HTMLHeadingElement>("label");
  const next = () => app.next();

  /** How many hints have been asked for, and which one is lit. A second press while one is lit starts its time again. */
  const [hints, setHints] = useState(0);
  const [lit, setLit] = useState(0);
  const hint = () => {
    setHints(hints + 1);
    setLit(hints + 1);
  };
  useEffect(() => {
    if (!lit) return;
    // Counted from when it has been drawn, or a slow phone could use up the time before showing it.
    let timer = 0;
    let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => (timer = window.setTimeout(() => setLit(0), HINT)))));
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [lit]);

  // To be shown the part and then tap it shows nothing was known. To name it still does.
  const pick = (id: string) => !picked && app.pick(id, tap && hints > 0);
  const spots = useSpots(scene, pick);
  const keys: Record<string, (() => void) | undefined> = picked
    ? { Enter: next, " ": next }
    : tap
      ? spots.keys
      : Object.fromEntries(step.options!.map((o, i) => [String(i + 1), () => pick(o)]));
  if (!picked) keys.h = hint;
  useKeys(keys);
  useEffect(() => {
    if (picked) document.querySelector(".label-it .verdict")?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  /** Which way it faces now, if it has been turned. */
  const [facing, setFacing] = useState<string | null>(null);
  const wrongName = picked && !step.right ? nameOf(picked) : "";

  return (
    <main class={`label-it ${picked ? "answered" : ""} ${picked && !step.right ? "not-it" : ""} ${tap ? "by-tap" : "by-name"}`}>
      <section class="ask-label">
        <p class="where">{tap ? "Label it" : "Label it. What is this?"}</p>
        <h1 ref={heading} tabIndex={-1}>
          {tap ? (
            <>
              Tap the <b>{lower(card.term)}</b>
            </>
          ) : (
            "Name the part"
          )}
        </h1>
        <p class="view">{facing ?? SCENES[scene]!.view}</p>
      </section>
      <Spot scene={scene} id={step.id} tap={tap} picked={picked} right={!!step.right} spots={spots} pick={pick} onFacing={setFacing} hint={{ on: lit > 0, give: hint }} />
      <section class="choices">
        {!tap && (
          <div class="opts" role="group" aria-label="Answers">
            {step.options!.map((o, i) => {
              const state = !picked ? "" : o === step.id ? "is-right" : o === picked ? "is-wrong" : "is-other";
              return (
                <button type="button" key={o} class={state} disabled={!!picked} onClick={() => pick(o)}>
                  <kbd>{i + 1}</kbd>
                  <span>
                    {nameOf(o)}
                    {state === "is-right" && <span class="sr"> (right answer)</span>}
                    {state === "is-wrong" && <span class="sr"> (your answer)</span>}
                  </span>
                  {state === "is-right" && <Tick />}
                  {state === "is-wrong" && <Cross />}
                </button>
              );
            })}
          </div>
        )}
        <div class="verdict" role="status">
          {picked && (
            <>
              <h2 class={step.right ? "yes" : "no"}>
                {step.right ? <Tick /> : <Cross />}
                {step.right ? "Correct" : tap ? `That's the ${lower(wrongName)}` : `Not quite. The answer is ${lower(card.term)}.`}
              </h2>
              {/* After a wrong tap the heading names what was tapped, so what was asked for is named here. */}
              <p>
                {tap ? (
                  <>
                    {!step.right && <Tick />}
                    <b>{card.term}:</b> {lower(card.definition)}.
                  </>
                ) : (
                  `${card.definition}.`
                )}
                {NOTES[step.id] && ` ${NOTES[step.id]}`}
              </p>
            </>
          )}
        </div>
        {tap && !picked && <NumbersButton spots={spots} />}
        {picked && (
          <footer>
            <button type="button" class="btn" onClick={next}>
              {app.run!.pos + 1 === app.run!.steps.length ? "Finish" : "Next"}
              <kbd>Enter</kbd>
            </button>
            <FlagButton app={app} card={card} />
          </footer>
        )}
      </section>
    </main>
  );
}
