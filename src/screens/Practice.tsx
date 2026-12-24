import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { cardById, decks } from "../content";
import { useKeys } from "../hooks";
import { BlitzIcon, MatchIcon, Next, OrderIcon, SortIcon } from "../icons";
import { canLabel } from "../label";
import { mixups } from "../mixups";
import { Plate } from "../Plate";
import { caseById, casesFor, GAME_NAMES, type GameName, GAMES, setsFor, vivasFor } from "../play";
import { deckOf, inScope, type Pool, ROUND, type RoundMode } from "../practice";
import { PulseDoor } from "./Pulse";
import { Page } from "./Root";
import { Subjects, TopicLine, TopicPicks } from "./Scope";

const POOLS: [Pool, string][] = [
  ["all", "All"],
  ["new", "New"],
  ["weak", "Weak spots"],
  ["flagged", "Flagged"],
];
const NONE: Record<Pool, string> = {
  all: "No cards here yet.",
  new: "You've met every card here.",
  weak: "No weak spots here yet. They show up once you miss a card.",
  flagged: "None of your flagged cards are here.",
};
/** What each game does, drawn small. A new game needs one of these and a place in GAMES, and then it has its button here. */
const DRAWN: Record<GameName, () => ComponentChildren> = { match: MatchIcon, blitz: BlitzIcon, sort: SortIcon, order: OrderIcon };

/** On a laptop there's room to keep the topics in view. */
const laptop = matchMedia("(min-width: 900px) and (min-height: 561px)");
function useLaptop() {
  const [wide, setWide] = useState(laptop.matches);
  useEffect(() => {
    const on = () => setWide(laptop.matches);
    laptop.addEventListener("change", on);
    return () => laptop.removeEventListener("change", on);
  }, []);
  return wide;
}

const some = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** What it's about comes first, and everything under it follows. Every way to practise is on this one screen, a tap away. */
export function Practice({ app }: { app: App }) {
  const f = app.filter;
  const wide = useLaptop();
  const deck = deckOf(f);
  const chosen = app.chosen();
  const going = app.practiceInProgress;
  const start = (mode: RoundMode) => () => app.practiseFrom(f, mode);
  const toLabel = chosen.filter((c) => canLabel(c.id)).length;
  const carryOn = () => app.go("round");

  const patients = casesFor(f);
  const seen = patients.filter((c) => app.played[c.id]).length;
  const spoken = vivasFor(f).length;
  const alike = mixups.filter((m) => [m.a, m.b].some((id) => inScope(f, cardById.get(id)!))).length;
  const games = GAME_NAMES.map((g) => [g, setsFor(f, g).length] as const);
  useKeys({
    c: chosen.length ? start("cards") : undefined,
    q: chosen.length ? start("quiz") : undefined,
    l: toLabel ? start("label") : undefined,
    p: () => app.go("cases"),
    v: () => app.go("viva"),
    x: alike ? () => app.playMix() : undefined,
    g: () => app.go("games"),
    Enter: going ? carryOn : undefined,
    ...Object.fromEntries(games.map(([g, n], i) => [String(i + 1), n ? () => app.playGame(g) : undefined])),
  });

  const n = Math.min(ROUND, chosen.length);
  const count = chosen.length
    ? `${n === chosen.length ? some(n, "card") : `${n} of ${chosen.length} cards`} in a round${toLabel < Math.min(n, 1) ? ", none to label" : toLabel < n ? `, ${toLabel} to label` : ""}`
    : f.pool === "flagged" && !app.flags.length
      ? "No flagged cards yet. Flag one from its answer."
      : NONE[f.pool];
  return (
    <Page app={app} name="practice">
      <main>
        <h1>Practice</h1>
        <PulseDoor app={app} />
        <div class="about-what">
          <Subjects app={app} />
          <TopicLine app={app} beside={wide} />
          {wide && (
            <div class="topic-list">
              <div>
                <TopicPicks app={app} only={f.deck} />
              </div>
            </div>
          )}
        </div>
        <div class="do" data-deck={deck || undefined}>
          {going && (
            <p class="resume">
              <span>
                {going.about}
                {going.steps.length > 1 && `, ${going.pos + 1} of ${going.steps.length}`}
              </span>
              <button type="button" class="text" onClick={carryOn}>
                Carry on
              </button>
            </p>
          )}
          <section class="with-cards" aria-labelledby="with-cards">
            <h2 id="with-cards">Cards</h2>
            <fieldset class="modes which-cards">
              <legend class="sr">Which cards</legend>
              {POOLS.map(([id, name]) => (
                <label key={id}>
                  <input type="radio" name="pool" checked={f.pool === id} onChange={() => app.setFilter({ pool: id })} />
                  <span>
                    {name} <em>{app.chosen({ ...f, pool: id }).length}</em>
                  </span>
                </label>
              ))}
            </fieldset>
            <div class="rounds">
              <button type="button" class="btn" disabled={!chosen.length} onClick={start("cards")}>
                Flashcards<kbd>C</kbd>
              </button>
              <button type="button" class="btn" disabled={!chosen.length} onClick={start("quiz")}>
                Quiz<kbd>Q</kbd>
              </button>
              <button type="button" class="btn" disabled={!toLabel} onClick={start("label")}>
                Label it<kbd>L</kbd>
              </button>
            </div>
            <p role="status">{count}</p>
          </section>
          <section class="think" aria-label="Reasoning and speaking">
            <button type="button" class="to-cases" onClick={() => app.go("cases")}>
              <Plate id={caseById.get(app.caseNext())!.pic} alt="" eager give={40} />
              <b>
                Patient cases <kbd>P</kbd>
              </b>
              <span>{!patients.length ? `None in ${decks[deck]}` : seen ? `${seen} of ${patients.length} done` : `${patients.length} to work out`}</span>
            </button>
            <button type="button" onClick={() => app.go("viva")}>
              <b>
                Quiz me <kbd>V</kbd>
              </b>
              <span>{spoken ? `${spoken} to answer aloud` : "No questions on this yet"}</span>
            </button>
            <button type="button" disabled={!alike} onClick={() => app.playMix()}>
              <b>
                Mix-ups <kbd>X</kbd>
              </b>
              <span>{alike ? `${some(alike, "pair")} to tell apart` : "No pairs on this yet"}</span>
            </button>
          </section>
          <section class="to-games" aria-labelledby="to-games">
            <header>
              <h2 id="to-games">Games</h2>
              <button type="button" class="text" onClick={() => app.go("games")}>
                Sets and best scores
                <Next />
                <kbd>G</kbd>
              </button>
            </header>
            <div class="game-row">
              {games.map(([g, sets], i) => {
                const Drawn = DRAWN[g];
                return (
                  <button type="button" key={g} disabled={!sets} onClick={() => app.playGame(g)}>
                    <Drawn />
                    <b>{GAMES[g].name}</b>
                    <span>{sets ? some(sets, "set") : "None yet"}</span>
                    <kbd>{i + 1}</kbd>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </Page>
  );
}
