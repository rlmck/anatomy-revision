import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { structures } from "../atlas/structures";
import { conditions } from "../conditions";
import { cards } from "../content";
import { useOffline, useUpdate, useUpdateCheck } from "../hooks";
import { Next } from "../icons";
import { cases } from "../play";
import { Plate } from "../Plate";
import type { Mode } from "../session";
import { chooseTheme, theme as current } from "../theme";
import { lookForUpdate, type Check } from "../update";
import { Page } from "./Root";
import { sourceName } from "./Session";

/** Chrome offers installing through an event that has to be caught early and kept. */
interface InstallEvent extends Event {
  prompt(): Promise<void>;
}
let installEvent: InstallEvent | null = null;
const installListeners = new Set<() => void>();
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e as InstallEvent;
  for (const fn of installListeners) fn();
});

const THEMES = [
  ["", "Match my device"],
  ["light", "Light"],
  ["dark", "Dark"],
] as const;

const LESSONS: [Mode, string][] = [
  ["mixed", "Mixed"],
  ["cards", "Flashcards"],
  ["quiz", "Quiz"],
];

const CHECKED: Record<Check, string> = {
  none: "",
  checking: "Looking for a newer version.",
  newest: "This is the newest version.",
  downloading: "A newer version is downloading. Keep this open for a few minutes.",
  late: "A newer version is out, but it can't be fetched yet. Try again in ten minutes.",
  failed: "Couldn't get the newest version. Check your connection and try again.",
};

/** What's in the app, each on a line to the figure. `y` is the label's height and `to` the end of its line, on a 720 by 600 picture. */
const INSIDE = [
  { n: cards.length, what: "cards", screen: "guides", side: "left", y: 84, to: [330, 112] },
  { n: cases.length, what: "patient cases", screen: "cases", side: "right", y: 84, to: [414, 86] },
  { n: structures.length, what: "parts in 3D", screen: "atlas", side: "left", y: 232, to: [338, 268] },
  { n: conditions.length, what: "conditions", screen: "conditions", side: "right", y: 232, to: [470, 338] },
] as const;

/** How many cards rest on each source, most first. A card with two counts for both. */
const SOURCES = (() => {
  const plain: Record<string, string> = { "an open-access paper": "Open-access papers", "SEER Training, National Cancer Institute": "US National Cancer Institute", "National Cancer Institute": "US National Cancer Institute" };
  const tally = new Map<string, number>();
  for (const c of cards) {
    const names = [c.source, c.source2].filter((u) => !!u).map((u) => plain[sourceName(u!)] ?? sourceName(u!));
    for (const name of new Set(names)) tally.set(name, (tally.get(name) ?? 0) + 1);
  }
  return [...tally].sort((a, b) => b[1] - a[1]);
})();

/** The number is what people are asked for, so it's set apart from when it was published. */
const [NUMBER, BUILT] = __VERSION__.split(". ") as [string, string];
const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

const Licence = ({ of }: { of: "by-sa/4.0" | "by/4.0" | "by-sa/3.0" }) => <a href={`https://creativecommons.org/licenses/${of}/`}>CC {of.toUpperCase().replace("/", " ")}</a>;

export function About({ app }: { app: App }) {
  return (
    <Page app={app} name="about">
      <main>
        <div class="front">
          <div class="figure-of">
            <Plate id="topic-direction" alt="The head, neck and chest with the skin removed, showing the muscles." eager />
            <svg class="leaders" viewBox="0 0 720 600" aria-hidden="true">
              {INSIDE.map(({ what, side, y, to: [x, end] }) => (
                <g key={what}>
                  <polyline pathLength="1" points={`${side === "left" ? 146 : 574},${y} ${x},${end}`} />
                  <circle cx={x} cy={end} r="5" />
                </g>
              ))}
            </svg>
            <ul>
              {INSIDE.map(({ n, what, screen, side, y }) => (
                <li key={what} class={side} style={{ top: `${y / 6}%` }}>
                  <a
                    href={`#/${screen}`}
                    onClick={(e) => {
                      e.preventDefault();
                      app.go(screen);
                    }}
                  >
                    <b>{n}</b> {what}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div class="title">
            <h1>About this app</h1>
            <p class="first">Anatomy for physiotherapy, relearnt in about 15 minutes a day. It's free, and there's no account.</p>
          </div>
        </div>
        <Device app={app} />
        <Learning />
        <Facts />
        <Credits />
      </main>
    </Page>
  );
}

function Device({ app }: { app: App }) {
  const offline = useOffline();
  const update = useUpdate();
  const check = useUpdateCheck();
  useEffect(() => void lookForUpdate(), []);
  const [theme, setTheme] = useState(current());
  const [canInstall, setCanInstall] = useState(!!installEvent);
  useEffect(() => {
    const fn = () => setCanInstall(!!installEvent);
    installListeners.add(fn);
    return () => void installListeners.delete(fn);
  }, []);

  return (
    <section class="device">
      <h2 class="sr">On this device</h2>
      <div class="version">
        <p>
          <b>{NUMBER}</b>
          <span class="sr">.</span> <span>{BUILT}</span>
        </p>
        {offline === "ready" && (
          <>
            {update === "none" && (
              <button type="button" class="btn quiet" disabled={check === "checking" || check === "downloading"} onClick={() => void lookForUpdate()}>
                Check for updates
              </button>
            )}
            <p role="status">{update === "none" ? CHECKED[check] : "A newer version is ready. Tap the message at the top to switch to it."}</p>
          </>
        )}
      </div>
      <div>
        <h3>Your daily lesson</h3>
        <p>What it's made of. A change also counts for one you've started.</p>
        <fieldset class="modes even">
          <legend class="sr">What the daily lesson is made of</legend>
          {LESSONS.map(([mode, name]) => (
            <label key={mode}>
              <input type="radio" name="mode" checked={app.mode === mode} onChange={() => app.setMode(mode)} />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div>
        <h3>With no signal</h3>
        <p>
          {offline === "ready"
            ? "Ready to use with no signal."
            : offline === "getting-ready"
              ? "Saving the app for use with no signal. Keep this open for a moment."
              : "This browser can't keep the app for use with no signal."}
        </p>
      </div>
      <div>
        <h3>Your answers</h3>
        <p>Your progress is saved here and is never sent anywhere.</p>
        <button type="button" class="text" onClick={() => app.go("progress")}>
          Move it to another device
          <Next />
        </button>
      </div>
      {!installed() && (
        <div>
          <h3>Install it</h3>
          {canInstall ? (
            <button
              type="button"
              class="btn quiet"
              onClick={() => {
                void installEvent?.prompt();
                installEvent = null;
                setCanInstall(false);
              }}
            >
              Install the app
            </button>
          ) : (
            <p>Open your browser's menu and choose Install or Add to Home screen. In Safari on a Mac, choose File, then Add to Dock.</p>
          )}
        </div>
      )}
      <div>
        <h3 id="theme">Light or dark</h3>
        <div class="modes" role="radiogroup" aria-labelledby="theme">
          {THEMES.map(([value, name]) => (
            <label key={value}>
              <input
                type="radio"
                name="theme"
                checked={theme === value}
                onChange={() => {
                  chooseTheme(value);
                  setTheme(value);
                }}
              />
              <span>{name}</span>
            </label>
          ))}
        </div>
      </div>
    </section>
  );
}

const Learning = () => (
  <section class="learning">
    <h2>What counts as learnt</h2>
    <dl>
      <div>
        <dt>Recalled on two days</dt>
        <dd>Once could be short-term memory. Leave a card too long and it stops counting until you recall it again.</dd>
      </div>
      <div>
        <dt>Never by luck</dt>
        <dd>A right answer in a quiz or a game doesn't make a card learnt, because it could be a guess.</dd>
      </div>
      <div>
        <dt>Back before it fades</dt>
        <dd>Each card returns around the time you'd start to forget it. One you miss comes back sooner.</dd>
      </div>
    </dl>
  </section>
);

const Facts = () => (
  <section class="facts-from">
    <div>
      <h2>Where the facts come from</h2>
      <p>Every card was checked against at least one open source, linked on its answer. This is how many cards rest on each. Some rest on two.</p>
      <p>
        <b>If a lecturer or course book disagrees, trust them</b> and flag the card. This is a revision aid, not medical advice.
      </p>
    </div>
    <ul>
      {SOURCES.map(([name, n]) => (
        <li key={name}>
          <span>{name}</span> <b>{n}</b>
        </li>
      ))}
    </ul>
  </section>
);

const Credits = () => (
  <section class="credits">
    <h2>Who made the pictures</h2>
    <p>Every picture of the body, still or 3D, is made from one model. These are the people behind it. What a body can't show, such as a nerve cell or a heart trace, was drawn for this app.</p>
    <ul>
      <li>
        <Plate id="body-front" alt="" />
        <h3>
          <a href="https://www.z-anatomy.com/">Z-Anatomy</a>
        </h3>
        <p>
          The whole body, by Gauthier Kervyn, licensed <Licence of="by-sa/4.0" />. It's based on <a href="https://lifesciencedb.jp/bp3d/">BodyParts3D</a> by Kousaku Okubo and the Database Center for Life Science, licensed{" "}
          <Licence of="by/4.0" />.
        </p>
      </li>
      <li>
        <Plate id="topic-brain" alt="" />
        <h3>
          <a href="https://brainder.org/research/brain-for-blender/">Brain for Blender</a>
        </h3>
        <p>
          Z-Anatomy's brain, by Anderson Winkler, licensed <Licence of="by-sa/3.0" />, with white matter from the University of Washington.
        </p>
      </li>
      <li>
        <Plate id="topic-cranial" alt="" />
        <h3>Cranial Nerves and Foramina</h3>
        <p>
          Z-Anatomy's cranial nerves, by the University of Dundee, CAHID, licensed <Licence of="by/4.0" />.
        </p>
      </li>
    </ul>
    <div class="small">
      <div>
        <h3>What was changed</h3>
        <p>
          For this app the model was made smaller, recoloured, and split or joined so that each part has one name. Its labels were removed and its joints made to move. The changed model, and the pictures taken of it, are shared under{" "}
          <Licence of="by-sa/4.0" />.
        </p>
      </div>
      <div>
        <h3>Diagrams</h3>
        <p>Drawn for this app. The heartbeat follows StatPearls (chapters on the P wave and on ECG reading), and the lung volumes follow the averages on Wikipedia.</p>
      </div>
      <div>
        <h3>Type</h3>
        <p>
          <span class="stix">STIX Two Text</span> and <b>Atkinson Hyperlegible Next</b>, both under the <a href="https://openfontlicense.org/">SIL Open Font License 1.1</a>.
        </p>
      </div>
    </div>
  </section>
);
