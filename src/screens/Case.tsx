import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { conditions } from "../conditions";
import { cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Next, Tick } from "../icons";
import { names } from "../label";
import { Mover } from "../Mover";
import { pictures, Plate } from "../Plate";
import { type Case, type CaseStep, setOf } from "../play";
import type { Step } from "../session";
import { scrollTop } from "../shell";
import { nameOf } from "./Label";
import { lower } from "../words";
import { sourceName } from "./Session";
import { NumbersButton, Spot, useSpots } from "./Spot";

/** A patient, one decision at a time. What was decided at each step is kept, and joins up at the end. */
export function CaseScreen({ app, step }: { app: App; step: Step }) {
  const c = setOf<Case>(step.set)!;
  const at = step.at ?? 0;
  if (at >= c.steps.length) return <Summary app={app} c={c} step={step} />;
  return <Ask key={at} app={app} c={c} s={c.steps[at]!} at={at} step={step} />;
}

/** The patient's notes. Read in full to begin with, then folded down to leave room for the question. */
function Notes({ c, s, folded }: { c: Case; s: CaseStep; folded: boolean }) {
  const [open, setOpen] = useState(!folded);
  return (
    <section class={`notes ${open ? "" : "folded"}`} aria-label="Patient">
      <p class="who">{c.who}</p>
      {open && <p class="story">{c.story}</p>}
      {s.more && <p class="more">{s.more}</p>}
      {folded && (
        <button type="button" class="text" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Fold the story away" : "Read the story again"}
        </button>
      )}
    </section>
  );
}

function Ask({ app, c, s, at, step }: { app: App; c: Case; s: CaseStep; at: number; step: Step }) {
  const picked = step.picks?.[at];
  const right = !!step.marks?.[at]?.right;
  const heading = useFocus<HTMLHeadingElement>("ask");
  const verdict = useRef<HTMLDivElement>(null);
  const next = () => app.nextInCase();
  const options = s.options ?? [];
  const choose = (i: number) => () => picked === undefined && app.answerCase(String(i), !!options[i]!.ok);
  const tap = (id: string) => picked === undefined && app.answerCase(id, names(s.tap!.id, id));
  const spots = useSpots(s.tap?.scene ?? "l1", tap);
  useKeys(picked !== undefined ? { Enter: next, " ": next } : s.tap ? spots.keys : Object.fromEntries(options.map((_, i) => [String(i + 1), choose(i)])));
  const answered = picked !== undefined;
  const seen = useRef(answered);
  useLayoutEffect(() => {
    // On a phone the answer can open below the fold.
    if (!answered || seen.current) return;
    verdict.current?.scrollIntoView({ block: "nearest" });
    // And the button after it, where that isn't fixed to the bottom of the screen.
    verdict.current?.parentElement?.querySelector("footer")?.scrollIntoView({ block: "nearest" });
  }, [answered]);

  const pic = answered ? (s.pic ?? c.pic) : c.pic;
  return (
    <main class={`case ${answered ? "answered" : ""} ${s.tap ? "by-tap" : ""} ${at === 0 ? "opening" : ""}`}>
      <div class="look" data-give={s.tap ? undefined : 110}>
        {s.tap ? (
          <Spot scene={s.tap.scene} id={s.tap.id} tap picked={picked} right={right} spots={spots} pick={tap} />
        ) : answered && s.move ? (
          <Mover id={s.move} label={s.short} />
        ) : (
          <Plate key={pic} id={pic} alt={answered && s.pic && cardById.has(s.pic) ? `${cardById.get(s.pic)!.term}, picked out on the body` : ""} eager class="arrive" />
        )}
      </div>
      <div class="words">
        {at === 0 && <h2 class="case-title">{c.title}</h2>}
        <Notes key={String(answered)} c={c} s={s} folded={at > 0 || answered} />
        <p class="where">{s.h}</p>
        <h1 ref={heading} tabIndex={-1} class="def">
          {s.q}
        </h1>
        {s.tap && !answered && <NumbersButton spots={spots} />}
        {!s.tap && (
          <div class="opts" role="group" aria-label="Answers">
            {options.map((o, i) => {
              const state = !answered ? "" : o.ok ? "is-right" : String(i) === picked ? "is-wrong" : "is-other";
              return (
                <button type="button" key={o.t} class={state} disabled={answered} onClick={choose(i)}>
                  <kbd>{i + 1}</kbd>
                  <span>
                    {o.t}
                    {state === "is-right" && <span class="sr"> (right answer)</span>}
                    {state === "is-wrong" && <span class="sr"> (your answer)</span>}
                    {answered && <small>{o.why}</small>}
                  </span>
                  {state === "is-right" && <Tick />}
                  {state === "is-wrong" && <Cross />}
                </button>
              );
            })}
          </div>
        )}
        <div class="verdict" role="status" ref={verdict}>
          {answered && (
            <>
              <h2 class={right ? "yes" : "no"}>
                {right ? <Tick /> : <Cross />}
                {right ? "That's it" : s.tap ? `That's ${lower(nameOf(picked))}. It's ${lower(s.short)}.` : "Not quite"}
              </h2>
              <p>{s.say}</p>
            </>
          )}
        </div>
        {answered && (
          <footer>
            <button type="button" class="btn" onClick={next}>
              {at + 1 === c.steps.length ? "See how it fits together" : "Next"}
              <kbd>Enter</kbd>
            </button>
          </footer>
        )}
      </div>
    </main>
  );
}

function Summary({ app, c, step }: { app: App; c: Case; step: Step }) {
  const heading = useFocus<HTMLHeadingElement>("end");
  const next = () => app.next();
  const alone = app.screen === "round";
  const another = () => app.playCase();
  useKeys({ Enter: next, " ": next, m: alone ? another : undefined });
  useEffect(() => scrollTop(), []);
  const right = step.marks!.filter((m) => m.right).length;
  // Only in a round of its own, as leaving an evening session halfway would be a surprise.
  const about = alone ? conditions.find((x) => x.case === c.id) : undefined;
  const sources = [...new Set([...c.steps, c.end].flatMap((s) => s.src ?? []))];
  return (
    <main class="case answered summing-up">
      <div class="look">
        <Plate id={pictures[c.steps[0]!.pic ?? ""] ? c.steps[0]!.pic! : c.pic} alt="" eager class="arrive" />
      </div>
      <div class="words">
        <p class="where">{c.title}</p>
        <h1 ref={heading} tabIndex={-1}>
          How it fits together
        </h1>
        <ol class="chain">
          {c.steps.map((s, i) => (
            <li key={s.h} class={step.marks![i]?.right ? "yes" : "no"} style={{ "--i": i }}>
              <i>{step.marks![i]?.right ? <Tick /> : <Cross />}</i>
              <span>{s.h}</span>
              <b>
                {s.short}
                <span class="sr">{step.marks![i]?.right ? " (you got this)" : " (you missed this)"}</span>
              </b>
            </li>
          ))}
        </ol>
        <p class="take">{c.end.t}</p>
        <p class="tally">
          {right === c.steps.length ? "You got every step." : `You got ${right} of ${c.steps.length} steps.`}
          {right < c.steps.length && " Any missed card you've already met will come back sooner."}
        </p>
        {about && (
          <button type="button" class="chip about" onClick={() => app.readAbout(about.id)}>
            Read about it: {about.name}
            <Next />
          </button>
        )}
        {sources.length > 0 && (
          <p class="source">
            Also checked against{" "}
            {sources.map((u, i) => (
              <>
                {i > 0 && ", "}
                <a href={u} target="_blank" rel="noreferrer">
                  {sourceName(u)}
                  {sources.filter((x) => sourceName(x) === sourceName(u)).length > 1 && ` (${sources.filter((x) => sourceName(x) === sourceName(u)).indexOf(u) + 1})`}
                </a>
              </>
            ))}
          </p>
        )}
        <footer>
          {alone && (
            <button type="button" class="btn quiet" onClick={another}>
              Another case<kbd>M</kbd>
            </button>
          )}
          <button type="button" class="btn" onClick={next}>
            {alone ? "Back to cases" : app.run!.pos + 1 === app.run!.steps.length ? "Finish" : "Next"}
            <kbd>Enter</kbd>
          </button>
        </footer>
      </div>
    </main>
  );
}
