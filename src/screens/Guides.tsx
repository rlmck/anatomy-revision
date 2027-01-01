import { useLayoutEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { PLACES } from "../atlas/anatomy";
import { type Card, cardById, cards, decks, type Topic, topics } from "../content";
import { Figure } from "../figures";
import { type GuideText, guides } from "../guides";
import { useFocus, useKeys } from "../hooks";
import { AtlasIcon, Back, Letters } from "../icons";
import { canLabel } from "../label";
import { Words } from "../Look";
import { change } from "../motion";
import { Mover } from "../Mover";
import { pictures, Plate } from "../Plate";
import { EVERYTHING } from "../practice";
import { strengths } from "../progress";
import { CardSheet, Level } from "./CardSheet";
import { ConditionLinks } from "./Conditions";
import { JointLink } from "./Joint";
import { JourneyDoor } from "./JourneyDoor";
import { Page } from "./Root";
import { SoreDoor } from "./SoreDoor";
import { lower } from "../words";

const inTopic = (id: string) => cards.filter((c) => c.topic === id);
const tally = (app: App, id: string) => {
  const all = inTopic(id);
  return { all: all.length, met: all.filter((c) => app.level(c.id) > 0).length, learnt: all.filter((c) => app.level(c.id) === 2).length };
};

/** Two arcs: how much has been met, and how much of that is learnt. */
export function Ring({ met, learnt, all, children }: { met: number; learnt: number; all: number; children?: preact.ComponentChildren }) {
  const arc = (n: number) => `${(n / all) * 100} 100`;
  return (
    <span class="ring">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="15.915" pathLength="100" />
        <circle class="met" cx="20" cy="20" r="15.915" pathLength="100" stroke-dasharray={arc(met)} />
        <circle class="learnt" cx="20" cy="20" r="15.915" pathLength="100" stroke-dasharray={arc(learnt)} />
      </svg>
      {children}
    </span>
  );
}

export function Guides({ app }: { app: App }) {
  const heading = useFocus<HTMLHeadingElement>("guides");
  return (
    <Page app={app} name="guides">
      <main>
        <div class="named">
          <h1 ref={heading} tabIndex={-1}>
            Guides
          </h1>
          <a
            href="#/glossary"
            class="chip"
            onClick={(e) => {
              e.preventDefault();
              app.go("glossary");
            }}
          >
            <Letters />
            Glossary
          </a>
        </div>
        <p class="lede">One page for each topic: the big picture, the parts, and how they work together.</p>
        <JourneyDoor />
        <SoreDoor app={app} />
        {Object.entries(decks).map(([deck, name]) => (
          <section key={deck} data-deck={deck}>
            <h2>{name}</h2>
            <ul class="covers">
              {topics
                .filter((t) => t.deck === deck)
                .map((t) => {
                  const n = tally(app, t.id);
                  return (
                    <li key={t.id}>
                      <a
                        href={`#/guide/${t.id}`}
                        class="cover"
                        onClick={(e) => {
                          e.preventDefault();
                          app.go("guide", { args: [t.id], from: e.currentTarget.querySelector(".pic") });
                        }}
                      >
                        <Plate id={`topic-${t.id}`} alt="" grow />
                        <b>{t.name}</b>
                        <Ring {...n} />
                        <span class="sr">
                          {n.met} of {n.all} met{n.learnt > 0 && `, ${n.learnt} learnt`}
                        </span>
                      </a>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </main>
    </Page>
  );
}

function Tile({ app, card, open }: { app: App; card: Card; open: (c: Card, from: Element) => void }) {
  const pic = pictures[card.id];
  return (
    <button type="button" class={`tile ${pic ? "" : "worded"}`} onClick={(e) => open(card, e.currentTarget)}>
      <span class="shot" data-growable="">
        {pic ? <Plate id={card.id} alt="" /> : <span class="say">{card.definition}</span>}
      </span>
      <span class="name">
        <b>{card.term}</b>
        <Level app={app} id={card.id} />
      </span>
    </button>
  );
}

export function Guide({ app, topic }: { app: App; topic: Topic }) {
  const g: GuideText | undefined = guides[topic.id];
  const list = (g?.groups.flatMap((x) => x.cards) ?? []).map((id) => cardById.get(id)!).filter(Boolean);
  const asked = cardById.get(app.args[1] ?? "");
  const [open, setOpen] = useState<Card | null>(asked?.topic === topic.id ? asked : null);
  const [step, setStep] = useState(0);
  const heading = useFocus<HTMLHeadingElement>(topic.id);
  const n = tally(app, topic.id);
  const strength = strengths([topic], cards, app.records)[0]!;
  const label = list.some((c) => canLabel(c.id));
  const place = PLACES.find((p) => p.topics[0] === topic.id) ?? PLACES.find((p) => p.topics.includes(topic.id));
  const filter = { ...EVERYTHING, deck: topic.deck, topics: [topic.id] };
  const cardsRound = () => app.practiseFrom(filter, "cards");
  const quizRound = () => app.practiseFrom(filter, "quiz");
  const labelRound = () => app.practiseFrom(filter, "label");
  useKeys(open ? {} : { Escape: () => app.go("guides"), c: cardsRound, q: quizRound, l: label ? labelRound : undefined });
  // Straight away, or it could reopen a card shut in the moment before it ran.
  useLayoutEffect(() => {
    setOpen(asked?.topic === topic.id ? asked : null);
  }, [app.args]); // a new list every time the address changes, so asking for the same card again opens it again

  const show = (c: Card, from: Element | null) => change(() => setOpen(c), from, "card");
  const shut = () => {
    const last = open;
    change(() => {
      setOpen(null);
      if (app.args[1]) history.replaceState(null, "", `#/guide/${topic.id}`);
    }, null, "shut", () => last && document.querySelector<HTMLElement>(`[data-card="${last.id}"] .tile`)?.focus({ preventScroll: true }));
  };
  if (!g) return null;
  const steps = g.together.steps;
  const at = steps[step]!;

  return (
    <Page app={app} name="guide" deck={topic.deck}>
      <main>
        <header class="hero">
          <a
            href="#/guides"
            class="up"
            onClick={(e) => {
              e.preventDefault();
              app.go("guides");
            }}
          >
            <Back />
            Guides
          </a>
          <div class="title">
            <h1 ref={heading} tabIndex={-1}>
              {topic.name}
            </h1>
            <p class="first">{g.big[0]!.t}</p>
          </div>
          <div class="art" data-grow="">
            <Plate id={`topic-${topic.id}`} alt="" eager />
          </div>
        </header>

        <div class="practice-bar" role="group" aria-label="Practice for this topic">
          <button type="button" class="btn" onClick={cardsRound}>
            Flashcards<kbd>C</kbd>
          </button>
          <button type="button" class="btn quiet" onClick={quizRound}>
            Quiz<kbd>Q</kbd>
          </button>
          {label && (
            <button type="button" class="btn quiet" onClick={labelRound}>
              Label it<kbd>L</kbd>
            </button>
          )}
        </div>

        <section class="big">
          <h2>The big picture</h2>
          {g.big.slice(1).map((p) => (
            <p key={p.t}>
              <Words t={p.t} />
            </p>
          ))}
          {place && pictures[`topic-${topic.id}`] && (
            <button type="button" class="chip" onClick={() => app.go("atlas", { args: [place.id] })}>
              <AtlasIcon />
              Explore it in 3D
            </button>
          )}
        </section>
        <JointLink app={app} topic={topic.id} />
        {topic.id === "arm" && <SoreDoor app={app} />}
        {g.figure && (
          <section class="figure">
            <Figure name={g.figure} />
          </section>
        )}

        <section class="parts-list">
          <h2>The parts to know</h2>
          {g.groups.map((x) => (
            <div class="group" key={x.name}>
              <h3>{x.name}</h3>
              <p>
                <Words t={x.t} />
              </p>
              <ul class="tiles">
                {x.cards.map((id) => (
                  <li key={id} data-card={id}>
                    <Tile app={app} card={cardById.get(id)!} open={show} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section class="together">
          <h2>How they work together</h2>
          <p class="scene-name">{g.together.name}</p>
          <div class="stepper">
            <div class="frame" key={at.fig ? "fig" : step}>
              {at.move ? <Mover key={at.move} id={at.move} label={at.h} /> : at.pic ? <Plate id={at.pic} alt="" eager /> : <Figure name={at.fig!} />}
            </div>
            <ol>
              {steps.map((s, i) => (
                <li key={s.h}>
                  <button type="button" aria-pressed={i === step} onClick={() => setStep(i)}>
                    <i>{i + 1}</i>
                    <span>
                      <b>{s.h}</b>
                      <span>{s.t}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section class="physio">
          <h2>Why it matters to a physio</h2>
          <dl>
            {g.physio.map((p) => (
              <div key={p.h}>
                <dt>{p.h}</dt>
                <dd>
                  <Words t={p.t} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <ConditionLinks app={app} topic={topic.id} />

        <section class="mix">
          <h2>Easily mixed up</h2>
          {g.mix.map((m) => (
            <figure key={m.a + m.b}>
              <div class="pair-up">
                {[m.a, m.b].map((id) => {
                  const c = cardById.get(id)!;
                  return (
                    <button type="button" key={id} class="half" data-deck={c.deck} onClick={(e) => show(c, e.currentTarget)}>
                      <span class="shot" data-growable="">
                        {pictures[id] ? <Plate id={id} alt="" /> : <span class="say">{c.definition}</span>}
                      </span>
                      <b>{c.term}</b>
                    </button>
                  );
                })}
              </div>
              <figcaption>
                <Words t={m.t} />
              </figcaption>
            </figure>
          ))}
        </section>

        <section class="yours">
          <Ring {...n}>
            <b>
              {n.learnt}
              <small>of {n.all}</small>
            </b>
          </Ring>
          <div>
            <h2>Your progress</h2>
            <p>
              {n.met === 0
                ? "You haven't met any of these cards yet. A round of flashcards is a good way in."
                : n.learnt === n.all
                  ? "Every card here is learnt. They'll come back now and then to keep them that way."
                  : `You've met ${n.met} of ${n.all} cards and learnt ${n.learnt}.`}
              {strength.percent !== null && ` ${strength.percent}% of your answers have been right: ${lower(strength.word!)}.`}
            </p>
          </div>
        </section>
      </main>
      {open && <CardSheet app={app} card={open} list={list.includes(open) ? list : [open]} open={setOpen} close={shut} />}
    </Page>
  );
}
