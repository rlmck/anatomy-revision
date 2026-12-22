import type { ComponentChildren } from "preact";
import type { App, Screen } from "../app";
import { BodyDefs } from "../art/Body";
import { useApp } from "../hooks";
import { About } from "./About";
import { Done } from "./Done";
import { SessionScreen } from "./Session";
import { Today } from "./Today";

const TITLES: Record<Screen, string> = { today: "Today", session: "Today's session", done: "Session finished", about: "About" };

export function Root({ app }: { app: App }) {
  useApp(app);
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
      {app.screen === "session" && app.current && <SessionScreen app={app} step={app.current} />}
      {app.screen === "done" && <Done app={app} />}
      {app.screen === "about" && <About app={app} />}
    </>
  );
}

export function Page({ app, name, children }: { app: App; name: string; children: ComponentChildren }) {
  const link = (screen: Screen, label: string) => (
    <a
      href={screen === "today" ? "#/" : `#/${screen}`}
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
          {link("about", "About")}
        </nav>
      </header>
      {children}
    </div>
  );
}
