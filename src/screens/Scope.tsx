import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { ALL, type App, describe, type Screen } from "../app";
import { cards, decks, topics } from "../content";
import { useFocus } from "../hooks";
import { Back, Cross, Next, Tick } from "../icons";
import { Plate } from "../Plate";
import { some } from "../words";
import { deckOf, decksIn, type Pool, toggleTopic } from "../practice";

/** A name short enough for five across a phone can only be had by breaking the long ones. */
const SUBJECTS: [id: string, name: string, broken: string, pic: string][] = [
  ["", "Everything", "Everything", "whole-spine"],
  ["found", "Foundations", "Foundations", "topic-movement"],
  ["msk", "Musculoskeletal", "Musculo\u00adskeletal", "topic-shoulder"],
  ["neuro", "Neuro", "Neuro", "topic-brain"],
  ["cardio", "Cardiorespiratory", "Cardio\u00adrespiratory", "topic-heart"],
];

/** The five subjects, as pictures. Choosing one clears any topics. */
export function Subjects({ app }: { app: App }) {
  const f = app.filter;
  return (
    <fieldset class="subjects">
      <legend class="sr">Subject</legend>
      {SUBJECTS.map(([id, name, broken, pic]) => (
        <label key={id} data-deck={id || undefined}>
          <input type="radio" name="deck" aria-label={name} checked={f.deck === id && (id !== "" || !f.topics.length)} onChange={() => app.setFilter({ deck: id, topics: [] })} />
          <Plate id={pic} alt="" eager />
          <span>{broken}</span>
        </label>
      ))}
    </fieldset>
  );
}

/** Topics to tick, under their subjects: all of them, or `only` one subject's. */
export function TopicPicks({ app, only, first }: { app: App; only?: string; first?: string }) {
  const f = app.filter;
  const order = Object.entries(decks).sort(([a], [b]) => Number(b === first) - Number(a === first));
  return (
    <>
      {order
        .filter(([deck]) => !only || deck === only)
        .map(([deck, name]) => (
          <fieldset key={deck} class="picks" data-deck={deck}>
            <legend>{name}</legend>
            {topics
              .filter((t) => t.deck === deck)
              .map((t) => {
                const all = cards.filter((c) => c.topic === t.id);
                return (
                  <label key={t.id}>
                    <input type="checkbox" checked={f.topics.includes(t.id)} onChange={() => app.setFilter(toggleTopic(f, t.id))} />
                    <Plate id={`topic-${t.id}`} alt="" />
                    <span>
                      {t.name}
                      <em>
                        {all.filter((c) => app.level(c.id) > 0).length} of {all.length} met
                      </em>
                    </span>
                    <i>
                      <Tick />
                    </i>
                  </label>
                );
              })}
          </fieldset>
        ))}
    </>
  );
}

const POOLS: [Pool, string][] = [
  ["all", "All of them"],
  ["new", "New to me"],
  ["weak", "Weak spots"],
  ["flagged", "Flagged"],
];

/** What a round is about: its topics and, for a round of `cards`, which of them. */
function Picker({ app, close, cards: which }: { app: App; close: () => void; cards?: boolean }) {
  const box = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // The subject chosen comes first. Kept as it was on opening, so the list doesn't jump about as topics are ticked.
  const [first] = useState(deckOf(app.filter));
  const f = app.filter;
  const n = app.chosen(which ? f : { ...f, pool: "all" }).length;
  const narrowed = f.topics.length > 0 || (!!which && f.pool !== "all");
  const name = which ? "Choose cards" : "Choose topics";
  useLayoutEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    heading.current!.focus();
    // Closed properly, so that focus goes back to where it was.
    return () => dialog.close();
  }, []);
  // The browser says so a moment after it has gone, and by then another may have been opened.
  const closed = (e: Event) => (e.currentTarget as HTMLElement).isConnected && close();
  return (
    <dialog class="picker" ref={box} aria-label={name} onCancel={close} onClose={closed} onClick={(e) => e.target === e.currentTarget && close()}>
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {name}
        </h2>
        <button type="button" class="round" onClick={close} aria-label="Close">
          <Cross />
        </button>
      </header>
      <div class="body">
        {which && (
          <fieldset class="which-cards">
            <legend>Which cards?</legend>
            {POOLS.map(([id, says]) => (
              <label key={id}>
                <input type="radio" name="pool" checked={f.pool === id} onChange={() => app.setFilter({ pool: id })} />
                <span>
                  {says}
                  <em>{app.chosen({ ...f, pool: id }).length}</em>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <TopicPicks app={app} first={first} only={which ? f.deck : undefined} />
      </div>
      <footer>
        <button type="button" class="btn quiet" disabled={!narrowed} onClick={() => app.setFilter({ topics: [], ...(which && { pool: "all" }) })}>
          Clear
        </button>
        <button type="button" class="btn" onClick={close}>
          {narrowed && !n ? "Done" : <>Use {narrowed ? `${n} ${n === 1 ? "card" : "cards"}` : f.deck ? "all of them" : "everything"}</>}
        </button>
      </footer>
    </dialog>
  );
}

/** One line saying what's been chosen, and the way to change it. For a round of `cards` it says which of them too. */
export function TopicLine({ app, cards: which }: { app: App; cards?: boolean }) {
  const [open, setOpen] = useState(false);
  const f = app.filter;
  const inDecks = decksIn(f);
  const all = `${topics.filter((t) => !inDecks.length || inDecks.includes(t.deck)).length} topics`;
  const pool = which && f.pool !== "all" ? describe({ deck: "", topics: [], pool: f.pool }) : "";
  const narrowed = f.topics.length > 0 || !!pool;
  const about = which ? "cards" : "topics";
  return (
    <>
      <div class={`topic-line ${narrowed ? "some" : ""}`} data-deck={deckOf(f) || undefined}>
        <button type="button" class="what" onClick={() => setOpen(true)}>
          <span>
            {f.topics.length ? describe({ ...f, pool: pool ? f.pool : "all" }) : pool ? `${pool} in all ${all}` : `All ${all}`}
            {which && <em>{some(app.chosen().length, "card")}</em>}
          </span>
          <b>
            {narrowed ? "Change" : "Choose"}
            <span class="sr"> {about}</span>
          </b>
          <Next />
        </button>
        {narrowed && (
          <button type="button" class="clear" onClick={() => app.setFilter({ topics: [], ...(which && { pool: "all" as const }) })} aria-label={which ? "Clear choices" : "Clear topics"}>
            <Cross />
          </button>
        )}
      </div>
      {open && <Picker app={app} close={() => setOpen(false)} cards={which} />}
    </>
  );
}

/** The heading of a page reached from Practice, with the way back. */
export function Head({ app, name, screen }: { app: App; name: string; screen: Screen }) {
  const heading = useFocus<HTMLHeadingElement>(screen);
  return (
    <div class="head">
      <a
        href={`#/practice/${app.filter.deck || ALL}`}
        class="round"
        aria-label="Back to Practice"
        onClick={(e) => {
          e.preventDefault();
          app.toPractice();
        }}
      >
        <Back />
      </a>
      <h1 ref={heading} tabIndex={-1}>
        {name}
      </h1>
    </div>
  );
}

/** Nothing about what's chosen, and the way out of it. */
export function Nothing({ app, children }: { app: App; children: ComponentChildren }) {
  const deck = deckOf(app.filter);
  const wider = app.filter.topics.length > 0 && !!deck;
  return (
    <div class="nothing">
      <p>{children}</p>
      <button type="button" class="btn quiet" onClick={() => app.setFilter({ deck: wider ? deck : "", topics: [] })}>
        Show {wider ? `all of ${decks[deck]}` : "everything"}
      </button>
    </div>
  );
}
