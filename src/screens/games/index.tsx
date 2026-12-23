import type { ComponentChildren } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { App } from "../../app";
import { clock } from "../../clock";
import { useFocus, useKeys } from "../../hooks";
import { type GameSet, GAMES, gameKey, type Order, type Pairs, setOf, type Sort } from "../../play";
import type { Mark, Score, Step } from "../../session";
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
  const props = { app, step, finish: (...args: Parameters<GameProps<Pairs>["finish"]>) => app.finishGame(...args) };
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
        {over && <EndButtons app={app} step={step} />}
      </div>
    </main>
  );
}

function Result({ score: { right, all, seconds, best, put }, game }: { score: Score; game: Step["game"] }) {
  const slips = all - right;
  const how = game === "blitz" ? `${right} right${slips ? `, ${slips} not` : ""}` : slips ? `${slips} ${slips === 1 ? "slip" : "slips"}` : "Not one slip";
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

function EndButtons({ app, step }: { app: App; step: Step }) {
  const next = () => app.next();
  const alone = app.screen === "round";
  const again = () => app.playGame(step.game!);
  useKeys({ Enter: next, " ": next, m: alone ? again : undefined });
  return (
    <footer>
      {alone && (
        <button type="button" class="btn" onClick={again}>
          Another round<kbd>M</kbd>
        </button>
      )}
      <button type="button" class={`btn ${alone ? "quiet" : ""}`} onClick={next}>
        {alone ? "Back to games" : app.run!.pos + 1 === app.run!.steps.length ? "Finish" : "Next"}
        <kbd>Enter</kbd>
      </button>
    </footer>
  );
}

export const bestOf = (app: App, step: Step) => app.played[gameKey(step.game!, step.set!)]?.best;
