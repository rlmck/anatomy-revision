import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { type Condition, conditionById, conditions, type Fact, sourceOf, type Tab, TABS } from "../conditions";
import { cardById } from "../content";
import { GradeDrawing } from "../figures/grades";
import { useFocus, useKeys } from "../hooks";
import { Alert, Back, Next } from "../icons";
import { Plate } from "../Plate";
import { caseById } from "../play";
import { scrollTop } from "../shell";
import { Page } from "./Root";
import { Head } from "./Scope";
import { SoreDoor } from "./SoreDoor";

/** Flips between working a patient out and reading about what they turned out to have. */
export function CaseSwitch({ app }: { app: App }) {
  return (
    <fieldset class="modes two">
      <legend class="sr">Work it out, or read about it?</legend>
      {(
        [
          ["cases", "Cases"],
          ["conditions", "Conditions"],
        ] as const
      ).map(([screen, name]) => (
        <label key={screen}>
          <input type="radio" name="cases" checked={app.screen === screen} onChange={() => app.go(screen, { replace: true })} />
          <span>{name}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Conditions({ app }: { app: App }) {
  useKeys({ Escape: () => app.toPractice() });
  return (
    <Page app={app} name="choose conditions">
      <main>
        <Head app={app} name="Conditions" screen="conditions" />
        <CaseSwitch app={app} />
        <p class="lede">How each one shows itself, how to test for it, how bad it is, and what helps.</p>
        <SoreDoor app={app} />
        <ul class="covers" data-deck="msk">
          {conditions.map((c) => (
            <li key={c.id}>
              <a
                href={`#/condition/${c.id}`}
                class="cover"
                onClick={(e) => {
                  e.preventDefault();
                  app.go("condition", { args: [c.id], from: e.currentTarget.querySelector(".pic") });
                }}
              >
                <Plate id={c.pic} alt="" grow />
                <b>{c.name}</b>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </Page>
  );
}

const Facts = ({ all, class: name = "" }: { all: Fact[]; class?: string }) => (
  <ul class={`facts ${name}`}>
    {all.map((f) => (
      <li key={f.t}>{f.t}</li>
    ))}
  </ul>
);

/** The pages behind whatever is on screen. */
export function Sources({ from, pages = sourceOf }: { from: (Fact | { src: string[] } | undefined)[]; pages?: typeof sourceOf }) {
  const keys = [...new Set(from.flatMap((f) => f?.src ?? []))];
  return (
    <p class="source">
      From{" "}
      {keys.map((k, i) => (
        <>
          {i > 0 && "; "}
          <a href={pages[k]!.u} target="_blank" rel="noreferrer">
            {pages[k]!.n}
          </a>
        </>
      ))}
    </p>
  );
}

function Signs({ app, c }: { app: App; c: Condition }) {
  const story = c.case && app.played[c.case] ? caseById.get(c.case) : undefined;
  return (
    <>
      <h2>What you'll hear and see</h2>
      <Facts all={c.tells} />
      <section class="flags">
        <h2>
          <Alert />
          Don't miss
        </h2>
        <Facts all={c.flags} />
      </section>
      <section class="anatomy">
        <h2>The anatomy behind it</h2>
        <ul>
          {c.cards.map((id) => {
            const card = cardById.get(id)!;
            return (
              <li key={id}>
                <button type="button" class="chip" onClick={() => app.go("guide", { args: [card.topic, id] })}>
                  {card.term}
                  <Next />
                </button>
              </li>
            );
          })}
        </ul>
        {story && (
          <button type="button" class="text" onClick={() => app.playCase(story.id)}>
            Do the case about this again: {story.title}
          </button>
        )}
      </section>
      <Sources from={[c.what, ...c.tells, ...c.flags]} />
    </>
  );
}

function Tests({ c }: { c: Condition }) {
  return (
    <>
      <h2>How to work it out</h2>
      <dl class="tests">
        {c.tests.map((t) => (
          <div key={t.h}>
            <dt>{t.h}</dt>
            <dd>{t.t}</dd>
          </div>
        ))}
      </dl>
      {c.testNote && <p class="aside-note">{c.testNote.t}</p>}
      <Sources from={[...c.tests, c.testNote]} />
    </>
  );
}

function Grade({ c }: { c: Condition }) {
  const [at, setAt] = useState(0);
  const g = c.grades;
  return (
    <>
      <h2>How bad is it?</h2>
      <p class="by">{g.by}.</p>
      <div class={`grading ${g.fig ? "drawn" : ""}`}>
        {g.fig && <GradeDrawing fig={g.fig} at={at} />}
        <ol>
          {g.list.map((x, i) => {
            const words = (
              <>
                <b>{x.h}</b>
                {x.n && <em>{x.n}</em>}
                <span>{x.t}</span>
              </>
            );
            return (
              <li key={x.h}>
                {g.fig ? (
                  <button type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
                    {words}
                  </button>
                ) : (
                  <div>{words}</div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {g.note && <p class="aside-note">{g.note.t}</p>}
      <Sources from={[g, g.note]} />
    </>
  );
}

function Rehab({ c }: { c: Condition }) {
  return (
    <>
      <h2>Exercise, stage by stage</h2>
      <p class="by">Examples to learn from. A real plan is made for the person in front of you.</p>
      <ol class="stages">
        {c.stages.map((s, i) => (
          <li key={s.h}>
            <i>{i + 1}</i>
            <div>
              <h3>{s.h}</h3>
              <p>{s.aim.t}</p>
              <ul>
                {s.ex.map((e) => (
                  <li key={e.x}>
                    <span>{e.x}</span>
                    {e.d && <strong>{e.d}</strong>}
                  </li>
                ))}
              </ul>
              {s.note && <p class="aside-note">{s.note.t}</p>}
            </div>
          </li>
        ))}
      </ol>
      {c.stageNote && <p class="aside-note">{c.stageNote.t}</p>}
      {c.stages.some((s) => s.ex.some((e) => !e.d)) && <p class="by">Where there's no dose, the sources don't give one.</p>}
      <Sources from={[...c.stages.flatMap((s) => [s.aim, ...s.ex, s.note]), c.stageNote]} />
    </>
  );
}

export function ConditionPage({ app, id }: { app: App; id: string }) {
  const c = conditionById.get(id)!;
  const heading = useFocus<HTMLHeadingElement>(id);
  const [tab, setTab] = useState<Tab>("Signs");
  useEffect(() => app.opened(id, tab), [id, tab]);
  const pick = (t: Tab) => {
    setTab(t);
    scrollTop();
  };
  const step = (by: number) => () => pick(TABS[(TABS.indexOf(tab) + by + TABS.length) % TABS.length]!);
  useKeys({ Escape: () => app.go("conditions"), ArrowRight: step(1), ArrowLeft: step(-1), ...Object.fromEntries(TABS.map((t, i) => [String(i + 1), () => pick(t)])) });
  return (
    <Page app={app} name={`guide condition ${tab === "Signs" ? "" : "deeper"}`} deck="msk">
      <main>
        <header class="hero">
          <a
            href="#/conditions"
            class="up"
            onClick={(e) => {
              e.preventDefault();
              app.go("conditions");
            }}
          >
            <Back />
            Conditions
          </a>
          <div class="title">
            <h1 ref={heading} tabIndex={-1}>
              {c.name}
            </h1>
            {tab === "Signs" && <p class="first">{c.what.t}</p>}
          </div>
          <div class="art" data-grow="">
            <Plate id={c.pic} alt="" eager />
          </div>
        </header>
        <div class="tabs" role="group" aria-label="About this condition">
          {TABS.map((t, i) => (
            <button type="button" key={t} aria-pressed={t === tab} onClick={() => pick(t)}>
              {t}
              <kbd>{i + 1}</kbd>
            </button>
          ))}
        </div>
        <div class="told-of" key={tab}>
          {tab === "Signs" && <Signs app={app} c={c} />}
          {tab === "Tests" && <Tests c={c} />}
          {tab === "Grade" && <Grade c={c} />}
          {tab === "Treat" && (
            <>
              <h2>What helps</h2>
              <Facts all={c.treat} />
              <Sources from={c.treat} />
            </>
          )}
          {tab === "Rehab" && <Rehab c={c} />}
        </div>
      </main>
    </Page>
  );
}

/** Links from a guide to the conditions that belong to it. */
export function ConditionLinks({ app, topic }: { app: App; topic: string }) {
  const all = conditions.filter((c) => c.topic === topic);
  if (!all.length) return null;
  return (
    <section class="see-conditions">
      <h2>Conditions here</h2>
      <p>How they show themselves, how to test for them, and the rehab.</p>
      {all.map((c) => (
        <button type="button" class="chip" key={c.id} onClick={() => app.go("condition", { args: [c.id] })}>
          {c.name}
          <Next />
        </button>
      ))}
    </section>
  );
}
