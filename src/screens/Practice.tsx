import { ALL, type App } from "../app";
import { cardById, cards, decks } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Back, Next } from "../icons";
import { canLabel } from "../label";
import { mixups } from "../mixups";
import { Plate } from "../Plate";
import { casesFor, GAME_NAMES, GAMES, setsFor, vivasFor } from "../play";
import { EVERYTHING, inScope, type Pool, type RoundMode } from "../practice";
import { some } from "../words";
import { PulseDoor } from "./Pulse";
import { Page } from "./Root";
import { TopicLine } from "./Scope";

/** The four subjects as they sit on the board, each with its picture. */
const BOARD = [
  ["msk", "topic-trunk"],
  ["neuro", "topic-brain"],
  ["cardio", "topic-heart"],
  ["found", "topic-movement"],
] as const;
const NONE: Record<Pool, string> = {
  all: "No cards here yet.",
  new: "You've met every card here.",
  weak: "No weak spots here yet. They show up once you miss a card.",
  flagged: "None of your flagged cards are here.",
};

export function Practice({ app }: { app: App }) {
  return app.args[0] ? <Subject key={app.args[0]} app={app} deck={app.args[0] === ALL ? "" : app.args[0]} /> : <Board app={app} />;
}

/** A round left half done. */
function Resume({ app }: { app: App }) {
  const going = app.practiceInProgress;
  if (!going) return null;
  return (
    <p class="resume">
      <span>
        {going.about}
        {going.steps.length > 1 && `, ${going.pos + 1} of ${going.steps.length}`}
      </span>
      <button type="button" class="text" onClick={() => app.go("round")}>
        Carry on
      </button>
    </p>
  );
}

/** Pulse, then one question: which subject? Four pictures that fill the screen, and everything at once where they meet. */
function Board({ app }: { app: App }) {
  const open = (deck: string, from?: Element) => app.go("practice", { args: [deck], from });
  // The keys for each way to practise work here too, on everything.
  const on = (then: () => void) => () => {
    app.filter = EVERYTHING;
    then();
  };
  const round = (mode: RoundMode) => () => app.practiseFrom(EVERYTHING, mode);
  useKeys({
    ...Object.fromEntries(BOARD.map(([deck], i) => [String(i + 1), () => open(deck)])),
    5: () => open(ALL),
    c: round("cards"),
    q: round("quiz"),
    l: round("label"),
    p: on(() => app.go("cases")),
    g: on(() => app.go("games")),
    v: on(() => app.go("viva")),
    x: on(() => app.playMix()),
    Enter: app.practiceInProgress ? () => app.go("round") : undefined,
  });
  return (
    <Page app={app} name="practice">
      <main>
        <h1>Practice</h1>
        <PulseDoor app={app} />
        <Resume app={app} />
        <div class="quarters">
          {BOARD.map(([deck, pic], i) => {
            const all = cards.filter((c) => c.deck === deck);
            return (
              <a
                key={deck}
                href={`#/practice/${deck}`}
                data-deck={deck}
                onClick={(e) => {
                  e.preventDefault();
                  open(deck, e.currentTarget);
                }}
              >
                <Plate id={pic} alt="" eager grow />
                <span>
                  <b>
                    {decks[deck]}
                    <kbd>{i + 1}</kbd>
                  </b>
                  <span>
                    {all.filter((c) => app.level(c.id) > 0).length} of {all.length} cards met
                  </span>
                </span>
              </a>
            );
          })}
          <a
            href={`#/practice/${ALL}`}
            class="every"
            onClick={(e) => {
              e.preventDefault();
              open(ALL);
            }}
          >
            A bit of everything
          </a>
        </div>
      </main>
    </Page>
  );
}

/** One way to practise. It isn't listed if there's nothing about what's chosen. */
function Way({ name, says, k, onClick }: { name: string; says: string; k: string; onClick?: () => void }) {
  if (!onClick) return null;
  return (
    <li>
      <button type="button" onClick={onClick}>
        <span>
          <b>{name}</b>
          <span>{says}</span>
        </span>
        <kbd>{k}</kbd>
        <Next />
      </button>
    </li>
  );
}

/** Every way to practise one subject, or all of them: the two used most as buttons, and the rest in a list. */
function Subject({ app, deck }: { app: App; deck: string }) {
  const heading = useFocus<HTMLHeadingElement>(deck);
  const f = app.filter;
  const chosen = app.chosen();
  const start = (mode: RoundMode) => () => app.practiseFrom(f, mode);
  const cardsRound = chosen.length ? start("cards") : undefined;
  const quizRound = chosen.length ? start("quiz") : undefined;
  const labelRound = chosen.some((c) => canLabel(c.id)) ? start("label") : undefined;
  const patients = casesFor(f);
  const seen = patients.filter((c) => app.played[c.id]).length;
  const cases = patients.length ? () => app.go("cases") : undefined;
  const found = GAME_NAMES.filter((g) => setsFor(f, g).length);
  const games = found.length ? () => app.go("games") : undefined;
  const aloud = vivasFor(f).length ? () => app.go("viva") : undefined;
  const alike = mixups.filter((m) => [m.a, m.b].some((id) => inScope(f, cardById.get(id)!))).length;
  const mix = alike ? () => app.playMix() : undefined;
  const up = () => app.go("practice");
  useKeys({ Escape: up, q: quizRound, c: cardsRound, l: labelRound, p: cases, g: games, v: aloud, x: mix, Enter: app.practiceInProgress ? () => app.go("round") : undefined });
  return (
    <Page app={app} name="practice subject" deck={deck || undefined}>
      <main>
        <header>
          <div class="art" data-grow="">
            <Plate id={BOARD.find(([d]) => d === deck)?.[1] ?? "topic-vessel"} alt="" eager />
          </div>
          <a
            href="#/practice"
            class="round"
            aria-label="Back to all subjects"
            onClick={(e) => {
              e.preventDefault();
              up();
            }}
          >
            <Back />
          </a>
          <h1 ref={heading} tabIndex={-1}>
            {decks[deck] ?? "A bit of everything"}
          </h1>
        </header>
        <div class="ways">
          <Resume app={app} />
          <TopicLine app={app} cards />
          <div class="rounds">
            <button type="button" class="btn" disabled={!quizRound} onClick={quizRound}>
              Quiz<kbd>Q</kbd>
            </button>
            <button type="button" class="btn quiet" disabled={!cardsRound} onClick={cardsRound}>
              Flashcards<kbd>C</kbd>
            </button>
          </div>
          <p role="status">{!chosen.length && (f.pool === "flagged" && !app.flags.length ? "No flagged cards yet. Flag one from its answer." : NONE[f.pool])}</p>
          <ul>
            <Way name="Label it" says="Name the part on the body" k="L" onClick={labelRound} />
            <Way name="Patient cases" says={seen ? `${seen} of ${patients.length} done` : `${patients.length} to work out`} k="P" onClick={cases} />
            <Way name="Games" says={found.map((g) => GAMES[g].name).join(", ")} k="G" onClick={games} />
            <Way name="Quiz me" says="Answer out loud, as in a viva" k="V" onClick={aloud} />
            <Way name="Mix-ups" says={`${some(alike, "pair")} to tell apart`} k="X" onClick={mix} />
          </ul>
        </div>
      </main>
    </Page>
  );
}
