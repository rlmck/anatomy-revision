import type { App } from "../app";
import { useKeys } from "../hooks";
import { Next } from "../icons";
import { minutes } from "../session";
import { BodyMap } from "./Map";
import { Page } from "./Root";

const ALL = { mixed: "", cards: ", all flashcards", quiz: ", all multiple choice" };

/** One thing to do, and the body it colours in. What's in the lesson, and every count, is left off on purpose. */
export function Today({ app }: { app: App }) {
  const going = app.inProgress;
  const finished = !going && app.finishedToday;

  const [button, about] = going
    ? ["Carry on your lesson", `You're on ${going.pos + 1} of ${going.steps.length}`]
    : finished
      ? ["Another 10 minutes", "If you'd like to keep going"]
      : ["Start your daily lesson", `About ${minutes(app.plan())} minutes${ALL[app.mode]}`];

  const begin = () => app.begin();
  useKeys({ Enter: begin, s: begin });
  return (
    <Page app={app} name="home">
      <main>
        <section class="session">
          {finished ? <h1>That's today done</h1> : <h1 class="sr">Your daily lesson</h1>}
          <div class="go">
            <button type="button" class={`btn start ${finished ? "quiet" : ""}`} onClick={begin}>
              <span class="what">
                <b>{button}</b> <span>{about}</span>
              </span>
              <kbd>Enter</kbd>
              <Next />
            </button>
          </div>
        </section>
        <BodyMap app={app} plain />
      </main>
    </Page>
  );
}
