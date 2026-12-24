import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { cards } from "../content";
import { useOffline, useUpdate, useUpdateCheck } from "../hooks";
import { chooseTheme, theme as current } from "../theme";
import { lookForUpdate, type Check } from "../update";
import { Page } from "./Root";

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

const CHECKED: Record<Check, string> = {
  none: "",
  checking: "Looking for a newer version.",
  newest: "This is the newest version.",
  downloading: "A newer version is downloading. Keep this open for a few minutes.",
  late: "A newer version is out, but it can't be fetched yet. Try again in ten minutes.",
  failed: "Couldn't get the newest version. Check your connection and try again.",
};

export function About({ app }: { app: App }) {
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

  const choose = (t: string) => {
    chooseTheme(t);
    setTheme(t);
  };

  return (
    <Page app={app} name="about">
      <main>
        <h1>About this app</h1>
        <section>
          <h2>On this device</h2>
          <p>
            {offline === "ready"
              ? "Ready to use with no signal."
              : offline === "getting-ready"
                ? "Saving the app for use with no signal. Keep this open for a moment."
                : "This browser can't keep the app for use with no signal."}{" "}
            Your progress is saved here and is never sent anywhere.
          </p>
          <p>{__VERSION__}</p>
          {offline === "ready" && (
            <>
              <p role="status">{update === "none" ? CHECKED[check] : "A newer version is ready. Tap the message at the top to switch to it."}</p>
              {update === "none" && (
                <button type="button" class="btn quiet" disabled={check === "checking" || check === "downloading"} onClick={() => void lookForUpdate()}>
                  Check for updates
                </button>
              )}
            </>
          )}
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
            <p>To install it, open your browser's menu and choose Install or Add to Home screen. In Safari on a Mac, choose File, then Add to Dock.</p>
          )}
          <fieldset class="theme">
            <legend>Light or dark</legend>
            {THEMES.map(([value, name]) => (
              <label key={value}>
                <input type="radio" name="theme" checked={theme === value} onChange={() => choose(value)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
        </section>

        <section>
          <h2>Where the facts come from</h2>
          <p>
            Each of the {cards.length} cards was checked against at least one open source, linked on its answer: mainly StatPearls, with the NHS, the US National Cancer Institute, open-access papers, the 1911 Encyclopaedia Britannica and Gray's Anatomy (1918). If a lecturer or course book disagrees, trust them and flag the card. This is a revision aid, not medical advice.
          </p>
        </section>

        <section>
          <h2>Artwork and type</h2>
          <p>
            Every picture of the body, still or 3D, is made from one model: <a href="https://www.z-anatomy.com/">Z-Anatomy</a> by Gauthier Kervyn, licensed{" "}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. It's based on <a href="https://lifesciencedb.jp/bp3d/">BodyParts3D</a> by Kousaku Okubo and the Database Center for
            Life Science, licensed <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          </p>
          <p>
            Z-Anatomy's brain comes from <a href="https://brainder.org/research/brain-for-blender/">Brain for Blender</a> by Anderson Winkler, licensed{" "}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, with white matter from the University of Washington. Its cranial nerves come from Cranial Nerves and Foramina by
            the University of Dundee, CAHID, licensed CC BY 4.0.
          </p>
          <p>
            For this app the model was made smaller, recoloured, and split or joined so that each part has one name. Its labels were removed and its joints made to move. The changed model, and the
            pictures taken of it, are shared under CC BY-SA 4.0. The diagrams were drawn for this app. The heartbeat follows StatPearls (chapters on the P wave and on ECG reading), and the lung volumes follow the averages on Wikipedia.
          </p>
          <p>
            Set in STIX Two Text and Atkinson Hyperlegible Next, both under the <a href="https://openfontlicense.org/">SIL Open Font License 1.1</a>.
          </p>
        </section>
      </main>
    </Page>
  );
}
