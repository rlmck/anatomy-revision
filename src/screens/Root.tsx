import type { ComponentChildren, ComponentType } from "preact";
import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import type { App, Screen } from "../app";
import { conditionById } from "../conditions";
import { cardById, topicById } from "../content";
import { useApp, useKeys, useUpdate } from "../hooks";
import { AtlasIcon, Book, PractiseIcon, ProgressIcon, Refresh, Search as SearchIcon, TodayIcon } from "../icons";
import { matchStatusBar } from "../theme";
import { holdUpdates, refresh } from "../update";
import { About } from "./About";
import { Done, Results } from "./Done";
import { setOf } from "../play";
import { Cases, Games, QuizMe } from "./Choose";
import { ConditionPage, Conditions } from "./Conditions";
import { Guide, Guides } from "./Guides";
import { Practise } from "./Practise";
import { Progress } from "./Progress";
import { Search } from "./Search";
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
  atlas: "Atlas",
  guides: "Guides",
  guide: "Guide",
  cases: "Patient cases",
  conditions: "Conditions",
  condition: "Condition",
  games: "Games",
  viva: "Quiz me",
};
const asking = (s: Screen) => s === "session" || s === "round";

/** The 3D code is only read in when the atlas is opened. */
let AtlasScreen: ComponentType<{ app: App }> | null = null;
const loadAtlas = () => import("./Atlas").then((m) => (AtlasScreen = m.Atlas));
function Atlas({ app }: { app: App }) {
  const [, ready] = useState(false);
  useEffect(() => void (AtlasScreen ?? loadAtlas().then(() => ready(true))), []);
  return AtlasScreen ? <AtlasScreen app={app} /> : <Page app={app} name="atlas-page whole">{null}</Page>;
}

export function Root({ app }: { app: App }) {
  useApp(app);
  // A question or a guide takes the colour of its subject, right up into the phone's status bar.
  const deck = (asking(app.screen) && app.current && (setOf(app.current.set) ?? cardById.get(app.current.id))?.deck) || (app.screen === "guide" && topicById.get(app.args[0]!)?.deck) || (app.screen === "condition" && "msk") || "";
  useLayoutEffect(() => {
    if (deck) document.documentElement.dataset.deck = deck;
    else delete document.documentElement.dataset.deck;
    matchStatusBar();
  }, [deck]);
  const inSession = asking(app.screen);
  useLayoutEffect(() => (inSession ? holdUpdates() : undefined), [inSession]);
  useKeys({ "/": asking(app.screen) || app.searching ? undefined : () => app.search(true) });
  document.title = `${app.screen === "guide" ? topicById.get(app.args[0]!)!.name : app.screen === "condition" ? conditionById.get(app.args[0]!)!.name : TITLES[app.screen]} · Anatomy revision`;
  return (
    <>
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
      {app.screen === "atlas" && <Atlas app={app} />}
      {app.screen === "guides" && <Guides app={app} />}
      {app.screen === "guide" && <Guide key={app.args[0]} app={app} topic={topicById.get(app.args[0]!)!} />}
      {app.screen === "cases" && <Cases app={app} />}
      {app.screen === "conditions" && <Conditions app={app} />}
      {app.screen === "condition" && <ConditionPage key={app.args[0]} app={app} id={app.args[0]!} />}
      {app.screen === "games" && <Games app={app} />}
      {app.screen === "viva" && <QuizMe app={app} />}
      {app.searching && <Search app={app} />}
    </>
  );
}

/** Says that a new version is waiting. Never shown during a session, nor over the 3D body or a guide's picture, where it would be in the way. */
function UpdateReady({ app }: { app: App }) {
  const update = useUpdate();
  const show = update !== "none" && app.screen !== "atlas" && app.screen !== "guide" && app.screen !== "condition";
  return (
    <div class="update" role="status">
      {show && (
        <button type="button" onClick={() => void refresh()}>
          <Refresh />
          {update === "refreshing" ? "Refreshing" : update === "busy" ? "Finish the session in your other window first" : "Update ready, tap to refresh"}
        </button>
      )}
    </div>
  );
}

const TABS: [Screen, string, () => ComponentChildren, Screen[]][] = [
  ["today", "Today", TodayIcon, ["done"]],
  ["atlas", "Atlas", AtlasIcon, []],
  ["guides", "Guides", Book, ["guide"]],
  ["practise", "Practise", PractiseIcon, ["results", "cases", "conditions", "condition", "games", "viva"]],
  ["progress", "Progress", ProgressIcon, []],
];

export function Page({ app, name, deck, children }: { app: App; name: string; deck?: string; children: ComponentChildren }) {
  const link = (screen: Screen, label: string, Icon?: () => ComponentChildren, also: Screen[] = []) => (
    <a
      href={screen === "today" ? "#/" : `#/${screen}`}
      class={screen === "about" ? "to-about" : undefined}
      aria-current={app.screen === screen || also.includes(app.screen) ? "page" : undefined}
      onClick={(e) => {
        e.preventDefault();
        app.go(screen);
      }}
    >
      {Icon && <Icon />}
      <span>{label}</span>
    </a>
  );
  return (
    <div class={`page ${name}`} data-deck={deck}>
      <header class="top">
        <strong>Anatomy</strong>
        <nav aria-label="Main">{TABS.map(([screen, label, icon, also]) => link(screen, label, icon, also))}</nav>
        <button type="button" class="find" onClick={() => app.search(true)} aria-label="Search">
          <SearchIcon />
          <span>Search</span>
          <kbd>/</kbd>
        </button>
        {link("about", "About")}
      </header>
      <UpdateReady app={app} />
      {children}
    </div>
  );
}
