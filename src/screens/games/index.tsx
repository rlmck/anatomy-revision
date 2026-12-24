import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { App } from "../../app";
import { clock } from "../../clock";
import { useFocus, useKeys } from "../../hooks";
import { Cross, Tick } from "../../icons";
import { type GameSet, GAMES, gameKey, type Order, type Pairs, setOf, type Sort } from "../../play";
import type { Mark, Said, Score, Step } from "../../session";
import { Blitz } from "./Blitz";
import { InOrder } from "./InOrder";
import { Match } from "./Match";
import { SortIt } from "./SortIt";

export interface GameProps<S extends GameSet> {
  app: App;
  step: Step;
  set: S;
  finish: (score: Omit<Score, "best">, marks: Mark[], mixed?: [string, string][]) => void;
}

export function GameScreen({ app, step }: { app: App; step: Step }) {
  const set = setOf<GameSet>(step.set)!;
  const props = { app, step, finish: (...args: Parameters<GameProps<Pairs>["finish"]>) => app.finishGame(step, ...args) };
  if (step.game === "match") return <Match {...props} set={set as Pairs} />;
  if (step.game === "blitz") return <Blitz {...props} set={set as Pairs} />;
  if (step.game === "sort") return <SortIt {...props} set={set as Sort} />;
  return <InOrder {...props} set={set as Order} />;
}

/** What every game has round it: what it is, how it's going, and how it went. */
export function Frame({ app, step, set, title = set.ask, aside, children, name }: { app: App; step: Step; set: GameSet; title?: string; aside?: ComponentChildren; children: ComponentChildren; name: string }) {
  const heading = useFocus<HTMLHeadingElement>("game");
  const over = !!step.picked;
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (over) end.current?.scrollIntoView({ block: "nearest" });
  }, [over]);
  return (
    <main class={`game ${name} ${over ? "answered" : ""}`}>
      <section class="ask-game">
        <p class="where">
          {GAMES[step.game!].name}
          <span class="set-name">: {set.name}</span>
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <div class="aside">{aside}</div>
      </section>
      {children}
      <div class="ending" ref={end}>
        <div class="verdict" role="status">
          {over && <Result score={step.score!} game={step.game!} />}
        </div>
        {over && step.score!.said && <Claims said={step.score!.said} />}
        {over && <EndButtons app={app} step={step} />}
      </div>
    </main>
  );
}

function Result({ score: { right, all, seconds, best, put }, game }: { score: Score; game: Step["game"] }) {
  const slips = all - right;
  const how = game === "blitz" ? `${right} right${slips ? `, ${slips} wrong` : ""}` : slips ? `${slips} ${slips === 1 ? "slip" : "slips"}` : "Not one slip";
  return (
    <>
      <h2 class="yes">{seconds !== undefined ? clock(seconds) : how}</h2>
      <p>
        {seconds !== undefined && `${how}. `}
        {best ? "Your best yet." : ""}
      </p>
      {put.length > 0 && (
        <ul class="put">
          {put.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Every claim again, with whether it was true and whether it was called rightly. The wrong ones come first. */
function Claims({ said }: { said: Said[] }) {
  return (
    <div class="claims">
      {[false, true].map((right) => {
        const list = said.filter((c) => c.right === right);
        return list.length > 0 && (
          <section key={String(right)} class={right ? "yes" : "no"}>
            <h3>{right ? "You got right" : "You got wrong"}</h3>
            <ul>
              {list.map((c, i) => (
                <li key={i}>
                  {right ? <Tick /> : <Cross />}
                  <div>
                    <p>{c.t}</p>
                    <p class="so">
                      <b>{right ? (c.ok ? "True." : "False.") : c.ok ? "You said false, but it's true." : "You said true, but it's false."}</b>
                      {!c.ok && ` ${c.truth}`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function EndButtons({ app, step }: { app: App; step: Step }) {
  const next = () => app.next();
  const alone = app.screen === "round";
  const again = () => app.playGame(step.game!);
  // A Blitz ends between two quick taps, and these buttons land where True and False were. The keys are different ones.
  const [ready, setReady] = useState(step.game !== "blitz");
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 700);
    return () => clearTimeout(t);
  }, []);
  useKeys({ Enter: next, " ": next, m: alone ? again : undefined });
  return (
    <footer>
      {alone && (
        <button type="button" class="btn" disabled={!ready} onClick={again}>
          Another round<kbd>M</kbd>
        </button>
      )}
      <button type="button" class={`btn ${alone ? "quiet" : ""}`} disabled={!ready} onClick={next}>
        {alone ? (app.home === "practice" ? "Back to Practice" : "Back to games") : app.run!.pos + 1 === app.run!.steps.length ? "Finish" : "Next"}
        <kbd>Enter</kbd>
      </button>
    </footer>
  );
}

export const bestOf = (app: App, step: Step) => app.played[gameKey(step.game!, step.set!)]?.best;
