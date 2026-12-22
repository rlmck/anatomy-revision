import { useEffect, useState } from "preact/hooks";
import type { App } from "../app";
import { cardById, cards } from "../content";
import { useOffline } from "../hooks";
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
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? "");
  const [canInstall, setCanInstall] = useState(!!installEvent);
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState("");
  useEffect(() => {
    const fn = () => setCanInstall(!!installEvent);
    installListeners.add(fn);
    return () => void installListeners.delete(fn);
  }, []);

  const chooseTheme = (t: string) => {
    setTheme(t);
    if (t) document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
    try {
      if (t) localStorage.setItem("theme", t);
      else localStorage.removeItem("theme");
    } catch {
      // The choice still holds until the app is closed.
    }
  };
  const bringIn = (raw: string) => {
    const n = app.importOld(raw);
    setResult(
      n === null
        ? "That isn't progress from the old app, so nothing has changed."
        : `Brought in ${n} ${n === 1 ? "card" : "cards"}. Anything you've answered more recently here was kept.`,
    );
    if (n !== null) setText("");
  };
  const flagged = app.flags.map((id) => cardById.get(id)).filter((c) => !!c);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(flagged.map((c) => `${c.term}: ${c.definition}`).join("\n"));
      setCopied("Copied.");
    } catch {
      setCopied("Couldn't copy. Select the list and copy it by hand.");
    }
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
                <input type="radio" name="theme" checked={theme === value} onChange={() => chooseTheme(value)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
        </section>

        <section>
          <h2>Flagged cards</h2>
          {flagged.length ? (
            <>
              <ul class="missed">
                {flagged.map((c) => (
                  <li key={c.id}>
                    <b>{c.term}</b>
                    <span>{c.definition}</span>
                  </li>
                ))}
              </ul>
              <button type="button" class="btn quiet" onClick={() => void copy()}>
                Copy as a list
              </button>
              <p role="status">{copied}</p>
            </>
          ) : (
            <p>If a card looks wrong or unclear, flag it from its answer. It'll be listed here to copy and send.</p>
          )}
        </section>

        <section>
          <h2>Progress from the old app</h2>
          <p>Choose the file saved from the old app, or paste its contents. It's added to what's here and doesn't replace it.</p>
          <label class="file btn quiet">
            Choose a file
            <input
              type="file"
              accept=".json,.txt,application/json,text/plain"
              onChange={async (e) => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                if (file) bringIn(await file.text());
                input.value = "";
              }}
            />
          </label>
          <label class="paste">
            Or paste it here
            <textarea rows={3} value={text} onInput={(e) => setText(e.currentTarget.value)} spellcheck={false} />
          </label>
          <button type="button" class="btn quiet" disabled={!text.trim()} onClick={() => bringIn(text)}>
            Bring it in
          </button>
          <p role="status">{result}</p>
        </section>

        <section>
          <h2>Where the facts come from</h2>
          <p>
            Each of the {cards.length} cards was checked against at least one open source, linked on its answer: mainly StatPearls, with the US National Cancer Institute's SEER Training
            Modules, open-access papers, the 1911 Encyclopaedia Britannica and Gray's Anatomy (1918). If a lecturer or course book disagrees, trust them and flag the card. This is a revision aid, not medical advice.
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
            Set in STIX Two Text and Atkinson Hyperlegible Next, both under the <a href="https://openfontlicense.org/">SIL Open Font License 1.1</a>.
          </p>
        </section>
      </main>
    </Page>
  );
}
