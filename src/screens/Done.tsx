import type { App } from "../app";
import { cardById, cards } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Tick } from "../icons";
import { course } from "../pace";
import { isQuiz, type Session, standing, type Step } from "../session";
import { BodyMap } from "./Map";
import { Page } from "./Root";

/** Cards got wrong anywhere, a game or a case included. One that hasn't been met yet will be taught first, so it isn't listed. */
const missedIn = (app: App, s: Session) =>
  [...new Set(s.steps.flatMap((x) => [...(x.right === false && (x.kind !== "mix" || app.records.has(x.id)) ? [x.id] : []), ...(x.marks ?? []).filter((m) => !m.right && app.records.has(m.id)).map((m) => m.id)]))].flatMap((id) => cardById.get(id) ?? []);

function Missed({ app, session }: { app: App; session: Session }) {
  const missed = missedIn(app, session);
  const slipped = session.steps.some((x) => x.right === false || x.marks?.some((m) => !m.right));
  return (
    <section class="review">
      {missed.length ? (
        <>
          <h2>Worth another look</h2>
          <p class="lede">These will come back sooner. There's nothing you need to do now.</p>
          <ul class="missed">
            {missed.map((c) => (
              <li key={c.id} data-deck={c.deck}>
                <b>{c.term}</b>
                <span>{c.definition}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2>{slipped ? "Nothing to go over" : "Nothing missed"}</h2>
          <p class="lede">{slipped ? "What you missed is on cards you haven't met yet. They'll be taught before they're asked again." : "You got every one. They'll come back further apart from now on."}</p>
        </>
      )}
    </section>
  );
}

/** The end of a round started from Practice. */
export function Results({ app }: { app: App }) {
  const s = app.practice!;
  const right = s.steps.filter((x) => x.right).length;
  const heading = useFocus<HTMLHeadingElement>("results");
  const more = s.viva || s.mix || app.chosen().length > 0;
  const again = () => app.again();
  const back = () => (s.viva ? app.go("viva") : app.toPractice());
  useKeys({ Escape: back, m: more ? again : undefined });
  return (
    <Page app={app} name="finish">
      <main>
        <section class="summary">
          <h1 ref={heading} tabIndex={-1}>
            {right} of {s.steps.length} {s.mode === "quiz" || s.label || s.mix ? "right" : s.viva ? "answered well" : "known"}
          </h1>
          <p class="lede">{s.about}</p>
          {s.mode === "quiz" && <p class="course">A right quiz answer could be luck, so it only nudges a card along. Recalling it as a flashcard is what fills in the body map.</p>}
          <div class="go two">
            <button type="button" class="btn quiet" disabled={!more} onClick={again}>
              Another round<kbd>M</kbd>
            </button>
            <button type="button" class="btn" onClick={back}>
              {s.viva ? "Back to Quiz me" : "Back to Practice"}
              <kbd>Esc</kbd>
            </button>
          </div>
        </section>
        <BodyMap app={app} before={app.before(s)} />
        <Missed app={app} session={s} />
      </main>
    </Page>
  );
}

/** What was in it: how many of each kind, all ticked off. */
function Checklist({ session: { steps, more } }: { session: Session }) {
  const rows = (
    [
      ["review", "review", "reviews", ""],
      ["new", "new", "new", " cards"],
      ["label", "to label", "to label", ""],
      ["quiz", "quiz", "quiz", " questions"],
      ["game", "game", "games", ""],
      ["case", "case", "cases", ""],
      ["mix", "mix-up", "mix-ups", ""],
    ] as [Step["kind"], string, string, string][]
  ).flatMap(([kind, one, many, rest]) => {
    const n = steps.filter((s) => s.kind === kind).length;
    return n ? [{ kind, n, name: n === 1 ? one : many, rest }] : [];
  });
  return (
    <ol class="list" aria-label={more ? "In this session" : "In today's lesson"}>
      {rows.map(({ kind, n, name, rest }) => (
        <li key={kind} class="done">
          <b>
            {n}
            <Tick />
          </b>{" "}
          <span>
            {name}
            <span class="sr">{rest} (done)</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Done({ app }: { app: App }) {
  const s = app.finishedToday!;
  const answered = s.steps.filter((x) => x.kind === "review" || x.kind === "new");
  const before = app.before(s);
  const gained = new Set(s.steps.filter((x) => x.id && app.level(x.id) > before(x.id)).map((x) => x.id)).size;
  const allQuiz = answered.length > 0 && answered.every(isQuiz);
  const met = answered.filter((x) => x.kind === "new").length;
  const reviewed = answered.length - met;
  const heading = useFocus<HTMLHeadingElement>("done");
  const again = () => app.begin();
  const home = () => app.go("today");
  useKeys({ Escape: home, m: again });

  const words = course(standing(cards, app.records, (id) => app.learnt(id)));
  const facts = [met && `met ${met} new ${met === 1 ? "card" : "cards"}`, reviewed && `went over ${reviewed} you'd seen before`].filter(Boolean);
  return (
    <Page app={app} name="finish">
      <main>
        <section class="summary">
          <h1 ref={heading} tabIndex={-1}>
            {s.more ? "That's another round done" : "That's today done"}
          </h1>
          <p class="lede">{gained ? `${gained} ${gained === 1 ? "card has" : "cards have"} more colour on the map. ` : ""}{facts.length ? `You ${facts.join(" and ")}.` : "A bit of extra practice always helps."}</p>
          <Checklist session={s} />
          <p class="course">
            <b>{words.lead}</b> {words.rest}
            {allQuiz && " Recalling a card as a flashcard is what counts it as known."}
          </p>
          <div class="go two">
            <button type="button" class="btn quiet" onClick={again}>
              Another 10 minutes<kbd>M</kbd>
            </button>
            <button type="button" class="btn" onClick={home}>
              Finish for today<kbd>Esc</kbd>
            </button>
          </div>
        </section>
        <BodyMap app={app} before={before} />
        <Missed app={app} session={s} />
      </main>
    </Page>
  );
}
