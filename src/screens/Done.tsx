import type { App } from "../app";
import { cardById, cards } from "../content";
import { useFocus, useKeys } from "../hooks";
import { course } from "../pace";
import { counts, isQuiz, type Session } from "../session";
import { BodyMap } from "./Map";
import { Page } from "./Root";
import { Checklist } from "./Today";

const missedIn = (s: Session) => [...new Set(s.steps.filter((x) => x.right === false).map((x) => x.id))].map((id) => cardById.get(id)!);

function Missed({ session }: { session: Session }) {
  const missed = missedIn(session);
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
          <h2>Nothing missed</h2>
          <p class="lede">You got every one. They'll come back further apart from now on.</p>
        </>
      )}
    </section>
  );
}

/** The end of a round started from Practise. */
export function Results({ app }: { app: App }) {
  const s = app.practice!;
  const right = s.steps.filter((x) => x.right).length;
  const heading = useFocus<HTMLHeadingElement>("results");
  const more = app.chosen().length > 0;
  const again = () => app.again();
  const back = () => app.go("practise");
  useKeys({ Escape: back, m: more ? again : undefined });
  return (
    <Page app={app} name="finish">
      <main>
        <section class="summary">
          <h1 ref={heading} tabIndex={-1}>
            {right} of {s.steps.length} {s.mode === "quiz" || s.label ? "right" : "known"}
          </h1>
          <p class="lede">{s.about}</p>
          {s.mode === "quiz" && <p class="course">A right quiz answer could be luck, so it only nudges a card along. Recalling it as a flashcard is what fills in the body map.</p>}
          <div class="go two">
            <button type="button" class="btn quiet" disabled={!more} onClick={again}>
              Another round<kbd>M</kbd>
            </button>
            <button type="button" class="btn" onClick={back}>
              Back to Practise<kbd>Esc</kbd>
            </button>
          </div>
        </section>
        <BodyMap app={app} before={app.before(s)} />
        <Missed session={s} />
      </main>
    </Page>
  );
}

export function Done({ app }: { app: App }) {
  const s = app.finishedToday!;
  const answered = s.steps.filter((x) => x.kind !== "quiz" && x.kind !== "label");
  const before = app.before(s);
  const gained = new Set(s.steps.filter((x) => app.level(x.id) > before(x.id)).map((x) => x.id)).size;
  const allQuiz = answered.length > 0 && answered.every(isQuiz);
  const met = answered.filter((x) => x.kind === "new").length;
  const reviewed = answered.length - met;
  const heading = useFocus<HTMLHeadingElement>("done");
  const again = () => app.begin();
  const home = () => app.go("today");
  useKeys({ Escape: home, m: again });

  const { coreAtDayStart } = counts(cards, app.records, app.today);
  const core = cards.filter((c) => c.tier === "core");
  const words = course(core.length, core.filter((c) => app.learnt(c.id)).length, coreAtDayStart, app.today);
  const facts = [met && `met ${met} new ${met === 1 ? "card" : "cards"}`, reviewed && `went over ${reviewed} you'd seen before`].filter(Boolean);
  return (
    <Page app={app} name="finish">
      <main>
        <section class="summary">
          <h1 ref={heading} tabIndex={-1}>
            {s.more ? "That's another round done" : "That's today done"}
          </h1>
          <p class="lede">{gained ? `${gained} ${gained === 1 ? "card has" : "cards have"} more colour on the map. ` : ""}{facts.length ? `You ${facts.join(" and ")}.` : "A bit of extra practice always helps."}</p>
          <Checklist session={{ ...s, pos: s.steps.length }} />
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
        <Missed session={s} />
      </main>
    </Page>
  );
}
