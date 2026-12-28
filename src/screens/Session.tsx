import { useRef, useState } from "preact/hooks";
import { type App, topicName } from "../app";
import { askOf, type Card, cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Flag, Knot, Tick, Turn, Undo } from "../icons";
import { Words } from "../Look";
import { deal, flip } from "../motion";
import { pictures, Plate, plateUrl, shows } from "../Plate";
import { type Case, setOf } from "../play";
import { ask } from "../quiz";
import { isQuiz, type Step } from "../session";
import { scrollTop } from "../shell";
import { lower } from "../words";
import { CaseScreen } from "./Case";
import { GameScreen } from "./games";
import { LabelIt } from "./Label";
import { MixUpScreen } from "./MixUp";
import { VivaScreen } from "./Viva";

/** Big enough to feel like an atlas, small enough that the longest word still fits its column. */
function termSize(term: string) {
  const longest = Math.max(...term.split(/[\s-]+/).map((w) => w.length));
  return { "--h-phone": `${Math.min(46, Math.floor(645 / longest))}px`, "--h-laptop": `${Math.min(76, Math.floor(960 / longest))}px` };
}

function Asked({ app, step }: { app: App; step: Step }) {
  if (step.kind === "case") return <CaseScreen app={app} step={step} />;
  if (step.kind === "game") return <GameScreen app={app} step={step} />;
  if (step.kind === "mix") return <MixUpScreen app={app} step={step} />;
  if (step.kind === "viva") return <VivaScreen app={app} step={step} />;
  const card = cardById.get(step.id)!;
  if (step.kind === "label") return <LabelIt app={app} card={card} step={step} />;
  return isQuiz(step) ? <Quiz app={app} card={card} step={step} /> : <Flashcard app={app} card={card} step={step} />;
}

export function SessionScreen({ app, step }: { app: App; step: Step }) {
  const s = app.run!;
  // A case on its own is a round of one, so what's counted is its steps.
  const inCase = step.kind === "case" ? setOf<Case>(step.set)!.steps.length : 0;
  const alone = s.steps.length === 1;
  const [n, all] = alone && inCase ? [Math.min(inCase, (step.at ?? 0) + 1), inCase] : [s.pos + 1, s.steps.length];
  const stop = () => (app.screen === "round" ? app.leave() : app.go("today"));
  const undo = app.canUndo ? () => app.takeBack() : undefined;
  useKeys({ Escape: stop, z: undo, f: step.id && step.kind !== "viva" ? () => app.toggleFlag(step.id) : undefined });
  return (
    <div class="run-page">
      <header class="run">
        <button type="button" class="quit" onClick={stop}>
          <Cross />
          <span>Stop for now</span>
          <kbd>Esc</kbd>
        </button>
        {alone && step.kind === "game" ? (
          <span class="track none" />
        ) : (
          <>
            <div class="track" role="progressbar" aria-label="Progress through this session" aria-valuemin={0} aria-valuemax={all} aria-valuenow={n} aria-valuetext={`${n} of ${all}`}>
              <i style={{ width: `${(n / all) * 100}%` }} />
            </div>
            <span class="count">
              {n} of {all}
            </span>
          </>
        )}
        {undo && <UndoButton app={app} />}
        {/* Said aloud, because the question that comes back may look like a new one. */}
        <span class="sr" role="status">
          {app.cameBack && "Answer taken back"}
        </span>
      </header>
      <Asked key={`${s.pos} ${step.id} ${step.set ?? ""} ${app.drawn}`} app={app} step={step} />
    </div>
  );
}

/** Takes back the last answer, for when a thumb slips. */
function UndoButton({ app }: { app: App }) {
  return (
    <button type="button" class="undo" onClick={() => app.takeBack()}>
      <Undo />
      Undo<kbd>Z</kbd>
    </button>
  );
}

export function FlagButton({ app, card }: { app: App; card: Card }) {
  const on = app.flags.includes(card.id);
  return (
    <button type="button" class="flag" aria-pressed={on} onClick={() => app.toggleFlag(card.id)}>
      <Flag on={on} />
      {on ? "Flagged" : "Flag this card"}
      <kbd>F</kbd>
    </button>
  );
}

const FACTS = [
  ["origin", "Origin"],
  ["insertion", "Insertion"],
  ["action", "Action"],
  ["nerve", "Nerve"],
] as const;

export function sourceName(url: string) {
  if (/ncbi\.nlm\.nih\.gov\/books/.test(url)) return "StatPearls";
  if (/seer\.cancer\.gov/.test(url)) return "SEER Training, National Cancer Institute";
  if (/cancer\.gov/.test(url)) return "National Cancer Institute";
  if (/nhs\.uk/.test(url)) return "NHS";
  if (/europepmc|ncbi\.nlm\.nih\.gov\/pmc|pmc\.ncbi/.test(url)) return "an open-access paper";
  if (/Britannica/.test(url)) return "Encyclopaedia Britannica (1911)";
  if (/wikisource|theodora/.test(url)) return "Gray's Anatomy (1918)";
  return new URL(url).hostname;
}

/** A well-known way to remember the card, kept behind a button so there's a chance to recall it first. Most cards have none. */
export function MemoryAid({ card }: { card: Card }) {
  const [shown, setShown] = useState("");
  const on = shown === card.id;
  const toggle = () => setShown(on ? "" : card.id);
  useKeys({ m: card.aid && toggle });
  if (!card.aid) return null;
  return (
    <div class="aid">
      <button type="button" class="chip" aria-expanded={on} onClick={toggle}>
        <Knot />
        {on ? "Hide memory aid" : "Show memory aid"}
        <kbd>M</kbd>
      </button>
      <div role="status">
        {on && (
          <>
            <p class="saying">{card.aid.t}</p>
            {card.aid.m && <p class="means">{card.aid.m}</p>}
          </>
        )}
      </div>
    </div>
  );
}

export function Answer({ card, asked }: { card: Card; asked?: boolean }) {
  const facts = FACTS.filter(([k]) => card[k]);
  return (
    <>
      <p class={asked ? "q" : "ex"}>
        <Words t={card.explanation} />
      </p>
      {asked && (
        <p class="asked">
          <b>You were asked:</b> {card.definition}
        </p>
      )}
      <MemoryAid card={card} />
      {facts.length > 0 && (
        <table class="facts">
          <tbody>
            {facts.map(([k, name]) => (
              <tr key={k} class={k}>
                <th scope="row">{name}</th>
                <td>
                  <Words t={card[k]!} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {card.source && (
        <p class="source">
          Checked against{" "}
          <a href={card.source} target="_blank" rel="noreferrer">
            {sourceName(card.source)}
          </a>
        </p>
      )}
    </>
  );
}

/** A picture of what the card is about, with a line from the word to the thing itself. */
export function Art({ card }: { card: Card }) {
  const p = pictures[card.id]!;
  return (
    <div class="art" data-grow="" data-give="110">
      <div class="frame">
        <Plate id={card.id} alt={shows(card)} eager />
        {p.at && (
          <svg class="pointer" viewBox={`0 0 ${p.w} ${p.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <polyline class="down" pathLength="1" points={`${p.at[0] * p.w},${p.h * 1.6} ${p.at[0] * p.w},${p.at[1] * p.h}`} />
            <polyline class="across" pathLength="1" points={`${p.w * 1.6},${p.at[1] * p.h} ${p.at[0] * p.w},${p.at[1] * p.h}`} />
            <circle cx={p.at[0] * p.w} cy={p.at[1] * p.h} r="8" />
          </svg>
        )}
      </div>
    </div>
  );
}

function Flashcard({ app, card, step }: { app: App; card: Card; step: Step }) {
  // After a slip, the answer is already up, so putting it right takes one tap.
  const [shown, setShown] = useState(app.cameBack);
  // True once it's been turned at all, so that the question doesn't arrive like a new card when it's turned back to.
  const [turned, setTurned] = useState(false);
  const face = useRef<HTMLElement>(null);
  const turning = useRef(false);
  const heading = useFocus<HTMLHeadingElement>(shown);
  const turn = () => {
    if (turning.current) return;
    turning.current = true;
    // Fetched ahead of the turn, so the picture is there when the other side comes round.
    if (!shown && pictures[card.id]) new Image().src = plateUrl(pictures[card.id]!.f);
    flip(face.current, () => {
      turning.current = false;
      setShown(!shown);
      setTurned(true);
      scrollTop();
    });
  };
  // Whether the meaning of a word was up when the tap began. The tap shuts it, and that's all it should do.
  const looking = useRef(false);
  /** A tap anywhere on the card that isn't meant for something on it, or the end of marking some words. */
  const tapped = (e: MouseEvent) => {
    if (looking.current || (e.target as Element).closest("a, button") || getSelection()?.type === "Range") return;
    turn();
  };
  const rate = (knew: boolean) => () => {
    deal(face.current, knew ? 1 : -1);
    app.rate(knew);
  };
  useKeys(shown ? { "1": rate(false), "2": rate(true), " ": turn } : { " ": turn, Enter: turn });

  const byTerm = step.side === "term";
  // The topic is held back when the word is what's being asked for: "Knee" above a question about the knee joint gives it away.
  const topic = byTerm || shown ? topicName(card) : "";
  const where = step.kind === "new" ? (topic ? `New card, ${lower(topic)}` : "New card") : topic;
  const art = !!pictures[card.id];
  return (
    <main class={`card ${shown ? "answer" : "ask"} ${shown && !art ? "plain" : ""} ${app.cameBack ? "came-back" : ""} ${turned ? "turned" : ""}`}>
      {/* Tapping anywhere on the card turns it over, and back again. A button on each side does the same for keyboards and screen readers. */}
      <section class="face" ref={face} onPointerDown={() => (looking.current = !!document.querySelector(".looked:popover-open"))} onClick={tapped}>
        {shown && art && <Art card={card} />}
        <article>
          {/* The biggest words on the back are always the answer. What was on the front comes back only as a small reminder. */}
          {shown && byTerm ? (
            <>
              <p class="name">
                <b>{card.term}</b>
                {card.full && <span>{card.full}</span>}
              </p>
              <h1 ref={heading} tabIndex={-1} class="def">
                {card.definition}
              </h1>
            </>
          ) : (
            <>
              {where && <p class="where">{where}</p>}
              {shown || byTerm ? (
                <h1 ref={heading} tabIndex={-1} style={termSize(card.term)}>
                  {card.term}
                </h1>
              ) : (
                <h1 ref={heading} tabIndex={-1} class="def">
                  {card.definition}
                </h1>
              )}
              {shown && card.full && <p class="full">{card.full}</p>}
            </>
          )}
          {shown ? (
            <>
              <Answer card={card} asked={!byTerm} />
              <FlagButton app={app} card={card} />
            </>
          ) : (
            <>
              <p class="q">{(byTerm && askOf.get(card.id)) || ask(card, step.side)}</p>
              <p class="hint">Say it, then check.</p>
            </>
          )}
        </article>
        {shown && (
          <button type="button" class="turn-back" onClick={turn} aria-label="Turn the card back over" title="Turn back over (Space)">
            <Turn />
          </button>
        )}
      </section>
      <footer>
        {shown ? (
          <div class="rate">
            <button type="button" class="no" onClick={rate(false)}>
              <Cross />
              Didn't know<kbd>1</kbd>
            </button>
            <button type="button" class="yes" onClick={rate(true)}>
              <Tick />
              Knew it<kbd>2</kbd>
            </button>
          </div>
        ) : (
          <button type="button" class="btn" onClick={turn}>
            Show answer<kbd>Space</kbd>
          </button>
        )}
      </footer>
    </main>
  );
}

function Quiz({ app, card, step }: { app: App; card: Card; step: Step }) {
  const options = (step.options ?? [card.id]).map((id) => cardById.get(id)).filter((c): c is Card => !!c);
  const picked = step.picked;
  const heading = useFocus<HTMLHeadingElement>("question");
  const next = () => app.next();
  useKeys(picked ? { Enter: next, " ": next } : Object.fromEntries(options.map((o, i) => [String(i + 1), () => app.pick(o.id)])));
  const byTerm = step.side === "term";
  const last = app.run!.pos + 1 === app.run!.steps.length;
  return (
    <main class={`quiz ${picked ? "answered" : ""}`}>
      <section class="question">
        <p class="where">
          {step.kind === "new" && "New card. "}
          {byTerm ? ask(card, "term") : "Which one is this?"}
        </p>
        <h1 ref={heading} tabIndex={-1} class={byTerm ? "" : "def"} style={byTerm ? termSize(card.term) : undefined}>
          {byTerm ? card.term : card.definition}
        </h1>
        <div class="verdict" role="status">
          {picked && (
            <>
              <h2>
                {step.right ? <Tick /> : <Cross />}
                {step.right ? "Correct" : byTerm ? "Not quite" : `Not quite. The answer is ${lower(card.term)}.`}
              </h2>
              <p>
                {card.full && <b>{card.full}. </b>}
                <Words t={card.explanation} />
              </p>
              <MemoryAid card={card} />
              {pictures[card.id] && <Plate id={card.id} class="told" alt={shows(card)} eager give={180} />}
              {!step.right && cardById.has(picked) && (
                <p class="other">
                  <b>{cardById.get(picked)!.term}:</b> {lower(cardById.get(picked)!.definition)}.
                </p>
              )}
            </>
          )}
        </div>
      </section>
      <section class="choices">
        <div class="opts" role="group" aria-label="Answers">
          {options.map((o, i) => {
            const state = !picked ? "" : o.id === card.id ? "is-right" : o.id === picked ? "is-wrong" : "is-other";
            return (
              <button type="button" key={o.id} class={state} disabled={!!picked} onClick={() => app.pick(o.id)}>
                <kbd>{i + 1}</kbd>
                <span>
                  {byTerm ? o.definition : o.term}
                  {state === "is-right" && <span class="sr"> (right answer)</span>}
                  {state === "is-wrong" && <span class="sr"> (your answer)</span>}
                </span>
                {state === "is-right" && <Tick />}
                {state === "is-wrong" && <Cross />}
              </button>
            );
          })}
        </div>
        <footer>
          {picked ? (
            <>
              <button type="button" class="btn" onClick={next}>
                {last ? "Finish" : "Next question"}
                <kbd>Enter</kbd>
              </button>
              <FlagButton app={app} card={card} />
            </>
          ) : null}
        </footer>
      </section>
    </main>
  );
}
