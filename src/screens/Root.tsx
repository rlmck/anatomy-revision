import type { ComponentChildren } from "preact";
import type { App, Screen } from "../app";
import { BodyDefs } from "../art/Body";
import { useLayoutEffect } from "preact/hooks";
import { cardById } from "../content";
import { useApp } from "../hooks";
import { matchStatusBar } from "../theme";
import { About } from "./About";
import { Done, Results } from "./Done";
import { Practise } from "./Practise";
import { Progress } from "./Progress";
import { SessionScreen } from "./Session";
import { Today } from "./Today";

const TITLES: Record<Screen, string> = {
  today: "Today",
  session: "Today's session",
  done: "Session finished",
  practise: "Practise",
  round: "Practice round",
  results: "Round finished",
  progress: "Progress",
  about: "About",
};
const asking = (s: Screen) => s === "session" || s === "round";

export function Root({ app }: { app: App }) {
  useApp(app);
  // A question takes the colour of its subject, right up into the phone's status bar.
  const deck = (asking(app.screen) && app.current && cardById.get(app.current.id)?.deck) || "";
  useLayoutEffect(() => {
    if (deck) document.documentElement.dataset.deck = deck;
    else delete document.documentElement.dataset.deck;
    matchStatusBar();
  }, [deck]);
  document.title = `${TITLES[app.screen]} · Anatomy revision`;
  return (
    <>
      <BodyDefs />
      {app.saveFailed && (
        <p class="notice" role="alert">
          This browser isn't saving progress. Leave private browsing, or free up some space, and open the app again.
        </p>
      )}
      {app.screen === "today" && <Today app={app} />}
      {asking(app.screen) && app.current && <SessionScreen key={app.screen} app={app} step={app.current} />}
      {app.screen === "done" && <Done app={app} />}
      {app.screen === "practise" && <Practise app={app} />}
      {app.screen === "results" && <Results app={app} />}
      {app.screen === "progress" && <Progress app={app} />}
      {app.screen === "about" && <About app={app} />}
    </>
  );
}

export function Page({ app, name, children }: { app: App; name: string; children: ComponentChildren }) {
  const link = (screen: Screen, label: string) => (
    <a
      href={screen === "today" ? "#/" : `#/${screen}`}
      class={screen}
      aria-current={app.screen === screen ? "page" : undefined}
      onClick={(e) => {
        e.preventDefault();
        app.go(screen);
      }}
    >
      {label}
    </a>
  );
  return (
    <div class={`page ${name}`}>
      <header class="top">
        <strong>Anatomy</strong>
        <nav aria-label="Main">
          {link("today", "Today")}
          {link("practise", "Practise")}
          {link("progress", "Progress")}
        </nav>
        {link("about", "About")}
      </header>
      {children}
    </div>
  );
}
