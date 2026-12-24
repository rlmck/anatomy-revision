import { type App, describe } from "../app";
import { type Card, cards, decks, topics } from "../content";
import { useKeys } from "../hooks";
import { canLabel } from "../label";
import { Plate } from "../Plate";
import { EVERYTHING, type Pool, ROUND, type RoundMode } from "../practice";
import { Page } from "./Root";

const DECKS: [string, string][] = [["", "Everything"], ...Object.entries(decks)];
const POOLS: [Pool, string][] = [
  ["all", "All cards"],
  ["weak", "Weak spots"],
  ["flagged", "Flagged"],
];

/** The kinds of practice that aren't a round of cards. Mix-ups starts at once, because there's nothing to choose. */
const WAYS = [
  ["cases", "Patient cases", "topic-hip", "p"],
  ["games", "Games", "topic-heart", "g"],
  ["viva", "Quiz me", "topic-brain", "v"],
  ["mix", "Mix-ups", "topic-arm", "x"],
] as const;

const metOf = (app: App, all: readonly Card[]) => {
  const learnt = all.filter((c) => app.learnt(c.id)).length;
  return `${all.filter((c) => app.level(c.id) > 0).length} of ${all.length} met${learnt ? `, ${learnt} learnt` : ""}`;
};

export function Practice({ app }: { app: App }) {
  const f = app.filter;
  const chosen = app.chosen();
  const going = app.practiceInProgress;
  const start = (mode: RoundMode) => () => app.practiseFrom(f, mode);
  const toLabel = chosen.filter((c) => canLabel(c.id)).length;
  const carryOn = () => app.go("round");
  const open = (screen: (typeof WAYS)[number][0]) => (screen === "mix" ? app.playMix() : app.go(screen));
  useKeys({ c: chosen.length ? start("cards") : undefined, q: chosen.length ? start("quiz") : undefined, l: toLabel ? start("label") : undefined, Enter: going ? carryOn : undefined, ...Object.fromEntries(WAYS.map(([screen, , , key]) => [key, () => open(screen)])) });

  // Topics appear once a subject is chosen.
  const shown = topics.filter((t) => t.deck === f.deck);
  const toggle = (id: string) => app.setFilter({ topics: f.topics.includes(id) ? f.topics.filter((t) => t !== id) : [...f.topics, id] });
  const n = Math.min(ROUND, chosen.length);
  const count =
    chosen.length > 0
      ? `${n === chosen.length ? (n === 1 ? "1 card" : `${n} cards`) : `${n} of ${chosen.length} cards`}: ${describe(f)}${toLabel && toLabel < n ? `. ${toLabel} to label` : ""}`
      : f.pool === "flagged"
        ? app.flags.length
          ? "None of your flagged cards are here."
          : "No flagged cards yet. Flag one from its answer."
        : "No weak spots here yet. They show up once you miss a card.";
  return (
    <Page app={app} name="practice">
      <main>
        <h1>Practice</h1>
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
        <div class="ways" data-give="46">
          {WAYS.map(([screen, name, pic, key]) => (
            <button type="button" key={screen} onClick={() => open(screen)}>
              <Plate id={pic} alt="" eager grow />
              <b>{name}</b>
              <kbd>{key.toUpperCase()}</kbd>
            </button>
          ))}
        </div>
        <h2 class="own">Your own round</h2>
        <div class="choose">
          <fieldset class="decks">
            <legend>Subject</legend>
            {DECKS.map(([id, name]) => (
              <label key={id} data-deck={id || undefined}>
                <input type="radio" name="deck" checked={f.deck === id && (id !== "" || !f.topics.length)} onChange={() => app.setFilter({ deck: id, topics: [] })} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          <fieldset class="pools">
            <legend>Which cards</legend>
            {POOLS.map(([id, name]) => (
              <label key={id}>
                <input type="radio" name="pool" checked={f.pool === id} onChange={() => app.setFilter({ pool: id })} />
                <span>
                  {name} <em>{app.chosen({ ...f, pool: id }).length}</em>
                </span>
              </label>
            ))}
          </fieldset>
        </div>
        <fieldset class="picks">
          <legend>Topics</legend>
          {shown.length ? (
            <>
              {shown.map((t) => {
                const all = cards.filter((c) => c.topic === t.id);
                return (
                  <label key={t.id} data-deck={t.deck}>
                    <input type="checkbox" checked={f.topics.includes(t.id)} onChange={() => toggle(t.id)} />
                    <Plate id={`topic-${t.id}`} alt="" />
                    <span>{t.name}</span>
                    <em>
                      {metOf(app, all)}
                    </em>
                  </label>
                );
              })}
              {f.topics.length > 0 && (
                <button type="button" class="text" onClick={() => app.setFilter({ ...EVERYTHING, deck: f.deck, pool: f.pool })}>
                  Clear topics
                </button>
              )}
            </>
          ) : (
            <p class="lede">All {topics.length}. Choose a subject to pick some.</p>
          )}
        </fieldset>
        <div class="go two">
          <p role="status">{count}</p>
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
      </main>
    </Page>
  );
}
