import type { ComponentChildren } from "preact";
import type { App } from "../app";
import { clock } from "../clock";
import { decks } from "../content";
import { useKeys } from "../hooks";
import { BlitzIcon, MatchIcon, Next, OrderIcon, SortIcon, Tick } from "../icons";
import { Plate } from "../Plate";
import { casesFor, GAME_NAMES, type GameName, GAMES, gameKey, setsFor, VIVA, vivasFor } from "../play";
import { deckOf } from "../practice";
import { CaseSwitch } from "./Conditions";
import { Page } from "./Root";
import { Head, Nothing, Subjects, TopicLine } from "./Scope";
import { useFacing, usePartner } from "./Viva";

/** What each game does, drawn small. A new game needs one of these and a place in GAMES, and then it's in the list. */
const DRAWN: Record<GameName, () => ComponentChildren> = { match: MatchIcon, blitz: BlitzIcon, sort: SortIcon, order: OrderIcon };

/** The cases in the subject chosen. The next one to do is marked, so there's nothing to decide. */
export function Cases({ app }: { app: App }) {
  const next = app.caseNext();
  const some = casesFor(app.filter);
  // What's next comes first in its subject, and what's been done comes last.
  const place = (id: string) => (id === next ? 0 : app.played[id] ? 2 : 1);
  const start = () => app.playCase(next);
  useKeys({ Escape: () => app.toPractice(), Enter: start });
  return (
    <Page app={app} name="choose cases">
      <main>
        <Head app={app} name="Patient cases" screen="cases" />
        <CaseSwitch app={app} />
        <p class="lede">A short story, then four or five decisions: which structure, which nerve, what you'd find, and why.</p>
        <Subjects app={app} />
        {!some.length && <Nothing app={app}>There are no cases in {decks[deckOf(app.filter)]} yet.</Nothing>}
        {Object.entries(decks)
          .filter(([deck]) => some.some((c) => c.deck === deck))
          .map(([deck, name]) => (
            <section key={deck} data-deck={deck}>
              <h2>{name}</h2>
              <ul class="case-list">
                {some
                  .filter((c) => c.deck === deck)
                  .sort((a, b) => place(a.id) - place(b.id))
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
  const games = GAME_NAMES.map((g) => [g, setsFor(app.filter, g)] as const);
  useKeys({ Escape: () => app.toPractice(), ...Object.fromEntries(games.map(([g, sets], i) => [String(i + 1), sets.length ? () => app.playGame(g) : undefined])) });
  return (
    <Page app={app} name="choose games">
      <main>
        <Head app={app} name="Games" screen="games" />
        <p class="lede">About a minute each. Play picks a set for you, or choose one.</p>
        <div class="scope">
          <Subjects app={app} />
          <TopicLine app={app} />
        </div>
        {games.every(([, sets]) => !sets.length) && <Nothing app={app}>There are no games about this yet.</Nothing>}
        <div class="game-list">
          {games.map(([g, sets], i) => {
            const Drawn = DRAWN[g];
            return sets.length > 0 && (
            <section key={g}>
              <header>
                <Drawn />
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
                {sets.map((s) => {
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
            );
          })}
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
  const [facing, setFacing] = useFacing();
  const [partner, setPartner] = usePartner();
  const n = Math.min(VIVA, vivasFor(app.filter).length);
  const start = () => app.playViva(!partner);
  useKeys({ Escape: () => app.toPractice(), Enter: n ? start : undefined });
  return (
    <Page app={app} name="choose quiz-me">
      <main>
        <div class="how">
          <Head app={app} name="Quiz me" screen="viva" />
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
          <Subjects app={app} />
          <TopicLine app={app} />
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
            <button type="button" class="btn" disabled={!n} onClick={start}>
              {n ? `Start ${n} ${n === 1 ? "question" : "questions"}` : "No questions on this yet"}
              <kbd>Enter</kbd>
            </button>
          </div>
        </div>
      </main>
    </Page>
  );
}
