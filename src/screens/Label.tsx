import { useEffect, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { boneOf } from "../atlas/anatomy";
import { landmarkById, structureById } from "../atlas/structures";
import { type Card, cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Tick } from "../icons";
import { names, SCENES, targetOf, targetsIn } from "../label";
import { Painted, type PaintedApi } from "../Painted";
import { pictures } from "../Plate";
import type { Step } from "../session";
import { FlagButton, lower } from "./Session";

const nameOf = (id: string) => cardById.get(id)?.term ?? structureById.get(id)?.name ?? "";

/** Name what the pointer shows, or tap what's named. The picture is the question, so nothing around it says what it is. */
export function LabelIt({ app, card, step }: { app: App; card: Card; step: Step }) {
  const scene = step.scene!;
  const picked = step.picked;
  const tap = step.how === "tap";
  const target = targetOf(step.id, scene)!;
  const heading = useFocus<HTMLHeadingElement>("label");
  const paint = useRef<PaintedApi>(null);
  const box = useRef<HTMLDivElement>(null);
  const [numbers, setNumbers] = useState(false);
  const [touched, setTouched] = useState<[number, number] | null>(null);
  const next = () => app.next();

  // The numbers run down the picture, so their order says nothing.
  const spots = targetsIn(scene).sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]).filter((t) => !landmarkById.has(t.id));
  const pick = (id: string) => !picked && app.pick(id);
  const number = (i: number) => () => {
    if (!numbers) return setNumbers(true);
    setTouched(spots[i]!.at);
    pick(spots[i]!.id);
  };
  const press = (e: MouseEvent) => {
    if (!tap || picked || (e.target as HTMLElement).closest("button")) return;
    const r = box.current!.getBoundingClientRect();
    const [x, y] = [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height];
    const id = paint.current?.at(x, y);
    if (!id) return;
    setTouched([x, y]);
    pick(id);
  };
  const keys: Record<string, (() => void) | undefined> = picked
    ? { Enter: next, " ": next }
    : tap
      ? { n: () => setNumbers(!numbers), ...Object.fromEntries(spots.slice(0, 9).map((_, i) => [String(i + 1), number(i)])) }
      : Object.fromEntries(step.options!.map((o, i) => [String(i + 1), () => pick(o)]));
  useKeys(keys);
  useEffect(() => {
    if (picked) document.querySelector(".label-it .verdict")?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  const bone = landmarkById.has(step.id) ? boneOf(step.id)?.id : undefined;
  const right = (part: string) => names(step.id, part) || part === bone;
  const [x, y] = target.at;
  // The line leaves the picture on the emptier side, away from the middle of the body.
  const side = x < 0.5 ? "left" : "right";
  const pic = pictures[scene]!;
  const wrongName = picked && !step.right ? nameOf(picked) : "";

  return (
    <main class={`label-it ${picked ? "answered" : ""} ${tap ? "by-tap" : "by-name"}`}>
      <section class="ask-label">
        <p class="where">{tap ? "Label it" : "Label it. What is this?"}</p>
        <h1 ref={heading} tabIndex={-1}>
          {tap ? (
            <>
              Tap the <b>{lower(card.term)}</b>
            </>
          ) : picked ? (
            card.term
          ) : (
            "Name the part"
          )}
        </h1>
        <p class="view">{SCENES[scene]!.view}</p>
      </section>
      <div class="canvas" ref={box} onClick={press} style={{ aspectRatio: `${pic.w} / ${pic.h}` }}>
        <Painted
          id={scene}
          api={paint}
          label={`${SCENES[scene]!.view}.${tap ? "" : " A pointer marks one part."}`}
          weight={(part) => (!picked ? 1 : right(part) ? 1 : picked === part || (!tap && names(picked, part)) ? 0.55 : 0)}
          slow={420}
        />
        {(!tap || picked) && (
          <svg class="pointer" viewBox={`0 0 ${pic.w} ${pic.h}`} aria-hidden="true">
            <polyline pathLength="1" points={`${side === "left" ? 8 : pic.w - 8},${y * pic.h} ${x * pic.w},${y * pic.h}`} />
            <circle class="ring" cx={x * pic.w} cy={y * pic.h} r="17" />
            <circle cx={x * pic.w} cy={y * pic.h} r="6.5" />
          </svg>
        )}
        {tap && picked && !step.right && touched && (
          <span class="missed-tap" style={{ left: `${touched[0] * 100}%`, top: `${touched[1] * 100}%` }}>
            <Cross />
          </span>
        )}
        {tap && numbers && !picked && spots.map((s, i) => (
          <button key={s.id} type="button" class="number" style={{ left: `clamp(33.5px, ${s.at[0] * 100}%, 100% - 33.5px)`, top: `${s.at[1] * 100}%` }} onClick={number(i)} aria-label={`Spot ${i + 1}`}>
            {i + 1}
          </button>
        ))}
      </div>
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
                {step.right ? "Correct" : tap ? `That's the ${lower(wrongName)}` : "Not quite"}
              </h2>
              <p>{card.definition}.</p>
            </>
          )}
        </div>
        {tap && !picked && (
          <button type="button" class="text" aria-pressed={numbers} onClick={() => setNumbers(!numbers)}>
            {numbers ? "Hide the numbers" : "Choose by number instead"}
            <kbd>N</kbd>
          </button>
        )}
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
