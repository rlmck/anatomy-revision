import { useState } from "preact/hooks";
import { type App, topicName } from "../app";
import { Body } from "../art/Body";
import { SHAPES, VIEWS } from "../art/muscles";
import { type Card, cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Cross, Flag, Tick } from "../icons";
import { Leaders } from "../Leaders";
import { isQuiz, type Step } from "../session";

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** Big enough to feel like an atlas, small enough that the longest word still fits its column. */
function termSize(term: string) {
  const longest = Math.max(...term.split(/[\s-]+/).map((w) => w.length));
  return { "--h-phone": `${Math.min(46, Math.floor(645 / longest))}px`, "--h-laptop": `${Math.min(76, Math.floor(960 / longest))}px` };
}

export function SessionScreen({ app, step }: { app: App; step: Step }) {
  const s = app.run!;
  const card = cardById.get(step.id)!;
  const n = s.pos + 1;
  const stop = () => app.go(app.screen === "round" ? "practise" : "today");
  useKeys({ Escape: stop, f: () => app.toggleFlag(card.id) });
  return (
    <div class="run-page">
      <header class="run">
        <button type="button" class="quit" onClick={stop}>
          <Cross />
          <span>Stop for now</span>
          <kbd>Esc</kbd>
        </button>
        <div class="track" role="progressbar" aria-label="Progress through this session" aria-valuemin={0} aria-valuemax={s.steps.length} aria-valuenow={n} aria-valuetext={`${n} of ${s.steps.length}`}>
          <i style={{ width: `${(n / s.steps.length) * 100}%` }} />
        </div>
        <span class="count">
          {n} of {s.steps.length}
        </span>
      </header>
      {isQuiz(step) ? <Quiz key={s.pos} app={app} card={card} step={step} /> : <Flashcard key={s.pos} app={app} card={card} step={step} />}
    </div>
  );
}

function FlagButton({ app, card }: { app: App; card: Card }) {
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
  ["origin", "Origin", "bone"],
  ["insertion", "Insertion", "bone"],
  ["action", "Action", "muscle"],
  ["nerve", "Nerve", "nerve"],
] as const;

export function sourceName(url: string) {
  if (/ncbi\.nlm\.nih\.gov\/books/.test(url)) return "StatPearls";
  if (/seer\.cancer\.gov/.test(url)) return "SEER Training, National Cancer Institute";
  if (/cancer\.gov/.test(url)) return "National Cancer Institute";
  if (/nhs\.uk/.test(url)) return "NHS";
  if (/europepmc|ncbi\.nlm\.nih\.gov\/pmc|pmc\.ncbi/.test(url)) return "an open-access paper";
  if (/Britannica/.test(url)) return "Encyclopaedia Britannica (1911)";
  if (/wikisource/.test(url)) return "Gray's Anatomy (1918)";
  return new URL(url).hostname;
}

function Answer({ card }: { card: Card }) {
  const facts = FACTS.filter(([k]) => card[k]);
  return (
    <>
      <p class="ex">{card.explanation}</p>
      {facts.length > 0 && (
        <table class="facts">
          <tbody>
            {facts.map(([k, name, kind]) => (
              <tr key={k} class={kind}>
                <th scope="row">{name}</th>
                <td>{card[k]}</td>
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

function Flashcard({ app, card, step }: { app: App; card: Card; step: Step }) {
  const [shown, setShown] = useState(false);
  const heading = useFocus<HTMLHeadingElement>(shown);
  const show = () => setShown(true);
  const rate = (knew: boolean) => () => app.rate(knew);
  useKeys(shown ? { "1": rate(false), "2": rate(true) } : { " ": show, Enter: show });

  // The topic is held back when the word is what's being asked for: "Knee" above a question about the knee joint gives it away.
  const topic = step.side === "term" || shown ? topicName(card) : "";
  const where = step.kind === "new" ? (topic ? `New card, ${lower(topic)}` : "New card") : topic;
  if (!shown)
    return (
      <main class="card ask">
        <article>
          {where && <p class="where">{where}</p>}
          {step.side === "term" ? (
            <h1 ref={heading} tabIndex={-1} style={termSize(card.term)}>
              {card.term}
            </h1>
          ) : (
            <h1 ref={heading} tabIndex={-1} class="def">
              {card.definition}
            </h1>
          )}
          <p class="q">{step.side === "term" ? "What does it mean? Say it, then check." : "What's the word for this? Say it, then check."}</p>
        </article>
        <footer>
          <button type="button" class="btn" onClick={show}>
            Show answer<kbd>Space</kbd>
          </button>
        </footer>
      </main>
    );

  const art = SHAPES[card.id];
  const view = VIEWS[card.id];
  return (
    <main class={`card answer plate ${art ? "" : "plain"}`}>
      {art && view && (
        <div class="art">
          <Body view={art.view} side={art.view === "front" ? "o" : "m"} fill={new Set(art.shapes)} viewBox={view.box} class="fig zoom" label={`${art.view === "front" ? "Front" : "Back"} view with ${lower(card.term)} filled in`} />
        </div>
      )}
      <article>
        <p class="where">{where}</p>
        <h1 ref={heading} tabIndex={-1} style={termSize(card.term)}>
          <span data-to={art && view ? `${art.view},${view.at.join(",")}` : undefined} data-main="">
            {card.term}
          </span>
        </h1>
        <p class="q">{card.definition}</p>
        <Answer card={card} />
      </article>
      {art && <Leaders />}
      <footer>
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
        <FlagButton app={app} card={card} />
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
          {byTerm ? "What does this mean?" : "Which one is this?"}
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
              <p>{card.explanation}</p>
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
              <button type="button" key={o.id} class={state} disabled={!!picked} onClick={() => app.pick(o.id)} data-id={o.id}>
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
