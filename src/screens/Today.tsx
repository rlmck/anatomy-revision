import type { App } from "../app";
import { cards } from "../content";
import { useKeys } from "../hooks";
import { Next, Tick } from "../icons";
import { course } from "../pace";
import { counts, minutes, type Mode, remaining, type Session, type Step } from "../session";
import { BodyMap } from "./Map";
import { Page } from "./Root";

/** The session at a glance: how many of each kind, ticked off as they're done. */
export function Checklist({ session }: { session: Session }) {
  const { steps, more } = session;
  const of = (k: Step["kind"]) => steps.filter((s) => s.kind === k);
  const rows = (
    [
      ["review", "review", "reviews", ""],
      ["new", "new", "new", " cards"],
      ["label", "to label", "to label", ""],
      ["quiz", "quiz", "quiz", " questions"],
      ["game", "game", "games", ""],
      ["case", "case", "cases", ""],
      ["mix", "mix-up", "mix-ups", ""],
    ] as const
  ).filter(([k]) => of(k).length);
  return (
    <ol class={`list ${rows.length > 4 ? "many" : ""}`} aria-label={more ? "In this session" : "In today's session"}>
      {rows.map(([kind, one, many, rest]) => {
        const all = of(kind).length;
        const left = remaining(session, kind);
        const done = left === 0;
        return (
          <li key={kind} class={done ? "done" : ""}>
            <b>
              {done ? all : left}
              {done && <Tick />}
            </b>{" "}
            <span>
              {(done ? all : left) === 1 ? one : many}
              {rest && <span class="sr">{rest}</span>}
              {done ? <span class="sr"> (done)</span> : left < all ? " left" : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const MODES: [Mode, string, string][] = [
  ["mixed", "Mixed", "a bit of everything"],
  ["cards", "Flashcards", "all flashcards"],
  ["quiz", "Quiz", "all multiple choice"],
];

function ModeChoice({ app }: { app: App }) {
  return (
    <fieldset class="modes">
      <legend class="sr">How would you like it?</legend>
      {MODES.map(([mode, name]) => (
        <label key={mode}>
          <input type="radio" name="mode" checked={app.mode === mode} onChange={() => app.setMode(mode)} />
          <span>{name}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Today({ app }: { app: App }) {
  const going = app.inProgress;
  const finished = app.finishedToday;
  const next = going ?? app.plan();
  const { coreAtDayStart } = counts(cards, app.records, app.today);
  const core = cards.filter((c) => c.tier === "core");
  const words = course(core.length, core.filter((c) => app.learnt(c.id)).length, coreAtDayStart, app.today);

  const [title, lede, button] = going
    ? ["Carry on where you stopped", `You're on ${going.pos + 1} of ${going.steps.length}. Your answers so far are saved.`, "Carry on"]
    : finished
      ? ["That's today done", "Come back tomorrow, or keep going if you like.", "Another 10 minutes"]
      : ["Today's session", `About ${minutes(next)} minutes: ${MODES.find(([m]) => m === app.mode)![2]}.`, "Start today's session"];

  const begin = () => app.begin();
  useKeys({ Enter: begin, s: begin });
  return (
    <Page app={app} name="home">
      <main>
        <section class="session">
          <h1>{title}</h1>
          <p class="lede">{lede}</p>
          <ModeChoice app={app} />
          <Checklist session={finished && !going ? finished : next} />
          <div class="go">
            <button type="button" class="btn" onClick={begin}>
              {button}
              <kbd>Enter</kbd>
              <Next />
            </button>
          </div>
          <p class="course">
            <b>{words.lead}</b> {words.rest}
          </p>
        </section>
        <BodyMap app={app} />
      </main>
    </Page>
  );
}
