import type { App } from "../app";
import { cardById, cards } from "../content";
import { useFocus, useKeys } from "../hooks";
import { course } from "../pace";
import { counts } from "../session";
import { Page } from "./Root";
import { Checklist } from "./Today";

export function Done({ app }: { app: App }) {
  const s = app.finishedToday!;
  const answered = s.steps.filter((x) => x.kind !== "quiz");
  const met = answered.filter((x) => x.kind === "new").length;
  const reviewed = answered.length - met;
  const missed = [...new Set(s.steps.filter((x) => x.right === false).map((x) => x.id))].map((id) => cardById.get(id)!);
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
          <p class="lede">{facts.length ? `You ${facts.join(" and ")}.` : "A bit of extra practice always helps."}</p>
          <Checklist session={{ ...s, pos: s.steps.length }} />
          <p class="course">
            <b>{words.lead}</b> {words.rest}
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
        <section class="review">
          {missed.length ? (
            <>
              <h2>Worth another look</h2>
              <p class="lede">These will come back sooner. There's nothing you need to do now.</p>
              <ul class="missed">
                {missed.map((c) => (
                  <li key={c.id}>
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
      </main>
    </Page>
  );
}
