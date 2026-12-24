import type { App } from "../app";
import { clock } from "../clock";
import { decks } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Next, Tick } from "../icons";
import { Plate } from "../Plate";
import { cases, GAME_NAMES, GAMES, gameKey, nextCase, VIVA, vivas } from "../play";
import { CaseSwitch } from "./Conditions";
import { Page } from "./Root";
import { useFacing, usePartner } from "./Viva";

/** Every case, by subject. The next one to do is marked, so there's nothing to decide. */
export function Cases({ app }: { app: App }) {
  const heading = useFocus<HTMLHeadingElement>("cases");
  const next = nextCase(app.records, app.played);
  const start = () => app.playCase(next);
  useKeys({ Escape: () => app.go("practice"), Enter: start });
  return (
    <Page app={app} name="choose cases">
      <main>
        <h1 ref={heading} tabIndex={-1}>
          Patient cases
        </h1>
        <CaseSwitch app={app} />
        <p class="lede">A short story, then four or five decisions: which structure, which nerve, what you'd find, and why.</p>
        {Object.entries(decks)
          .filter(([deck]) => cases.some((c) => c.deck === deck))
          .map(([deck, name]) => (
            <section key={deck} data-deck={deck}>
              <h2>{name}</h2>
              <ul class="case-list">
                {cases
                  .filter((c) => c.deck === deck)
                  .map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => app.playCase(c.id)}>
                        <Plate id={c.pic} alt="" grow />
                        <span>
                          <b>{c.title}</b>
                          <span>{c.who}</span>
                          {app.played[c.id] ? (
                            <em class="was-done">
                              <Tick />
                              Done
                            </em>
                          ) : (
                            c.id === next && <em>Next one for you</em>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
      </main>
    </Page>
  );
}

export function Games({ app }: { app: App }) {
  const heading = useFocus<HTMLHeadingElement>("games");
  useKeys({ Escape: () => app.go("practice"), ...Object.fromEntries(GAME_NAMES.map((g, i) => [String(i + 1), () => app.playGame(g)])) });
  return (
    <Page app={app} name="choose games">
      <main>
        <h1 ref={heading} tabIndex={-1}>
          Games
        </h1>
        <p class="lede">About a minute each. Play picks a set for you, or choose one.</p>
        <div class="game-list">
          {GAME_NAMES.filter((g) => GAMES[g].sets.length).map((g, i) => (
            <section key={g}>
              <header>
                <div>
                  <h2>{GAMES[g].name}</h2>
                  <p>{GAMES[g].how}</p>
                </div>
                <button type="button" class="btn" onClick={() => app.playGame(g)}>
                  Play<span class="sr"> {GAMES[g].name}</span>
                  <kbd>{i + 1}</kbd>
                </button>
              </header>
              <ul>
                {GAMES[g].sets.map((s) => {
                  const played = app.played[gameKey(g, s.id)];
                  const best = g === "match" || g === "blitz" ? played?.best : undefined;
                  return (
                    <li key={s.id} data-deck={s.deck}>
                      <button type="button" onClick={() => app.playGame(g, s.id)}>
                        <span>{s.name}</span>
                        {played && <em>{best === undefined ? "Played" : `Best ${g === "match" ? clock(best) : best}`}</em>}
                        <Next />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </Page>
  );
}

const TOGETHER = [
  ["Read it out.", "Both of you can see the question."],
  ["Lift the cover.", "The model answer is on the asker's side. The other person looks away and talks."],
  ["Ask why.", "There's a follow-up, with its answer. Then mark what you heard."],
];
const ALONE = [
  ["Say it out loud.", "All of it, in whole sentences. Thinking it isn't the same."],
  ["Lift the cover.", "Tick off the points you said."],
  ["Say why.", "There's a follow-up, under a cover of its own. Then mark yourself."],
];

export function QuizMe({ app }: { app: App }) {
  const heading = useFocus<HTMLHeadingElement>("quizme");
  const [facing, setFacing] = useFacing();
  const [partner, setPartner] = usePartner();
  const deck = vivas.some((v) => v.deck === app.filter.deck) ? app.filter.deck : "";
  const start = () => app.playViva(deck, !partner);
  useKeys({ Escape: () => app.go("practice"), Enter: start });
  const choices: [string, string][] = [["", "Everything"], ...Object.entries(decks).filter(([d]) => vivas.some((v) => v.deck === d))];
  return (
    <Page app={app} name="choose quiz-me">
      <main>
        <div class="how">
          <h1 ref={heading} tabIndex={-1}>
            Quiz me
          </h1>
          <p class="lede">{partner ? "Practice for a viva, for two people and one screen." : "Practice for a viva. Answer out loud, as if someone had asked you. Nothing is recorded."}</p>
          <ol>
            {(partner ? TOGETHER : ALONE).map(([b, rest]) => (
              <li key={b}>
                <b>{b}</b> {rest}
              </li>
            ))}
          </ol>
        </div>
        <div class="set-up">
          <fieldset class="decks">
            <legend>Subject</legend>
            {choices.map(([id, name]) => (
              <label key={id} data-deck={id || undefined}>
                <input type="radio" name="deck" checked={deck === id} onChange={() => app.setFilter({ deck: id, topics: [] })} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          <fieldset class="pools who">
            <legend>Who's asking?</legend>
            {([[false, "I'm on my own"], [true, "Someone's with me"]] as const).map(([v, name]) => (
              <label key={name}>
                <input type="radio" name="who" checked={partner === v} onChange={() => setPartner(v)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          {partner && (
          <fieldset class="pools seats">
            <legend>Where are you sitting?</legend>
            {([[false, "Side by side"], [true, "Opposite each other"]] as const).map(([v, name]) => (
              <label key={name}>
                <input type="radio" name="seats" checked={facing === v} onChange={() => setFacing(v)} />
                <span>{name}</span>
              </label>
            ))}
            {facing && <p class="lede">Lay the phone flat between you. The question turns to face the person answering.</p>}
          </fieldset>
          )}
          <div class="go">
            <button type="button" class="btn" onClick={start}>
              Start {Math.min(VIVA, vivas.filter((v) => !deck || v.deck === deck).length)} questions<kbd>Enter</kbd>
            </button>
          </div>
        </div>
      </main>
    </Page>
  );
}
