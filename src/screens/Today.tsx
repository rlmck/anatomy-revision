import type { App } from "../app";
import { cardById, cards, topicById } from "../content";
import { useKeys } from "../hooks";
import { course } from "../pace";
import { counts, minutes, type Mode, remaining, type Session, type Step } from "../session";
import { BodyMap } from "./Map";
import { Page } from "./Root";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Movements, arm bones and shoulder": the topics that turn up most. */
function topicsIn(steps: Step[]) {
  const n = new Map<string, number>();
  for (const s of steps) {
    const t = cardById.get(s.id)?.topic;
    if (t) n.set(t, (n.get(t) ?? 0) + 1);
  }
  const names = [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => topicById.get(t)!.short);
  const text = n.size > names.length ? `${names.join(", ")} and more` : names.join(" and ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function quizAbout(quiz: Step[]) {
  if (quiz.every((q) => q.picked)) return `${quiz.filter((q) => q.right).length} of ${quiz.length} right`;
  return quiz.length === 1 ? "One question to finish" : `${quiz.length} questions to finish`;
}

export function Checklist({ session }: { session: Session }) {
  const { steps, more } = session;
  const of = (k: Step["kind"]) => steps.filter((s) => s.kind === k);
  const rows = [
    { kind: "review" as const, name: plural(of("review").length, "review"), about: "Cards you've met before" },
    { kind: "new" as const, name: plural(of("new").length, "new card"), about: topicsIn(of("new")) },
    { kind: "quiz" as const, name: "Quiz round", about: quizAbout(of("quiz")) },
  ].filter((r) => of(r.kind).length);
  return (
    <ol class="list" aria-label={more ? "In this session" : "In today's session"}>
      {rows.map((r) => {
        const left = remaining(session, r.kind);
        const done = left === 0;
        const part = !done && left < of(r.kind).length;
        return (
          <li key={r.kind} class={done ? "done" : ""}>
            <i aria-hidden="true">
              <svg viewBox="0 0 20 20">
                <path d="M4.5 10.5l3.6 3.6 7.4-8.2" />
              </svg>
            </i>
            <b>
              {r.name}
              {done && <span class="sr"> (done)</span>}
            </b>
            <span>{part ? `${left} to go` : r.about}</span>
          </li>
        );
      })}
    </ol>
  );
}

const MODES: [Mode, string, string][] = [
  ["mixed", "Mixed", "flashcards, then a quiz round"],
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
