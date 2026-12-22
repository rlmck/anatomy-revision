import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { cards } from "../content";
import { useOffline } from "../hooks";
import { chooseTheme, theme as current } from "../theme";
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

export function About({ app }: { app: App }) {
  const offline = useOffline();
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
            The body figure is adapted from <a href="https://commons.wikimedia.org/wiki/File:Muscles_front_and_back.svg">Muscles front and back</a> by OpenStax, Tomáš Kebert and umimeto.org,
            licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Colours were changed, labels removed, and some shapes split so that muscles can be shown
            separately. The adapted figure is shared under the same licence.
          </p>
          <p>
            The brain is adapted from <a href="https://commons.wikimedia.org/wiki/File:Brain_diagram_without_text.svg">Brain diagram without text</a> by Mysid and Was a bee, after Gray's Anatomy
            (1918), in the public domain. The heart is adapted from <a href="https://commons.wikimedia.org/wiki/File:Heart_numlabels.svg">Heart numlabels</a> by Wapcaplet, edited by Stanisław Skowron,
            licensed <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, and is shared under the same licence. The lungs are adapted from{" "}
            <a href="https://commons.wikimedia.org/wiki/File:Lungs_diagram_simple.svg">Lungs diagram simple</a> by Patrick J. Lynch, medical illustrator, licensed{" "}
            <a href="https://creativecommons.org/licenses/by/2.5/">CC BY 2.5</a>. Colours were changed and labels removed.
          </p>
          <p>
            Set in STIX Two Text and Atkinson Hyperlegible Next, both under the <a href="https://openfontlicense.org/">SIL Open Font License 1.1</a>.
          </p>
        </section>
      </main>
    </Page>
  );
}
