import { useState } from "preact/hooks";
import type { App } from "../app";
import { cardById, cards, topics } from "../content";
import { dayKey } from "../dates";
import { useKeys } from "../hooks";
import { EVERYTHING } from "../practice";
import { ENOUGH, missedMost, strengths, weakSpots } from "../progress";
import { BodyMap, MapKey } from "./Map";
import { Page } from "./Root";
import { WholeApp } from "./WholeApp";

const MISSED_SHOWN = 6;
const SHADE = { "Needs work": "weak", "Getting there": "fair", Strong: "good" };
const cardsWord = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

export function Progress({ app }: { app: App }) {
  const core = cards.filter((c) => c.tier === "core");
  const learnt = core.filter((c) => app.learnt(c.id)).length;
  const started = cards.some((c) => app.records.has(c.id));
  const all = strengths(topics, cards, app.records);
  const rated = all.filter((s) => s.answers > 0);
  const untouched = all.filter((s) => s.answers === 0).map((s) => s.topic);
  const missed = missedMost(cards, app.records, app.time);
  const weak = weakSpots(cards, app.records, app.time);
  const practise = (mode: "cards" | "quiz") => () => app.practiseFrom({ ...EVERYTHING, pool: "weak" }, mode);
  useKeys({ w: weak.length ? practise("cards") : undefined, q: weak.length ? practise("quiz") : undefined });

  return (
    <Page app={app} name="progress">
      <main>
        <WholeApp app={app} />
        <div class="whole">
          <h2>{learnt === core.length ? `All ${core.length} core cards learnt` : learnt ? `${learnt} of ${core.length} core cards learnt` : started ? "A good start" : "The body map"}</h2>
          <p class="lede">
            {started
              ? "Colour deepens when you've met a card, and fills in once you've recalled it on two different days. Tap a part to open its guide."
              : "Colour deepens as you meet each part, and fills in once you've recalled it on two different days."}
          </p>
          <BodyMap app={app}>
            <MapKey />
          </BodyMap>
        </div>

        <div class="detail">
          <section>
            <h2>Strength by topic</h2>
            {rated.length ? (
              <>
                <p class="lede">The share of your answers that were right.</p>
                <table class="topics">
                  <tbody>
                    {rated.map(({ topic, percent, word, answers }) => (
                      <tr key={topic.id} class={word ? SHADE[word] : ""}>
                        <th scope="row">
                          <button
                            type="button"
                            onClick={() => {
                              app.go("guide", { args: [topic.id] });
                            }}
                          >
                            {topic.name}
                          </button>
                        </th>
                        {percent === null ? (
                          <td class="w" colSpan={2}>
                            {ENOUGH - answers} more {ENOUGH - answers === 1 ? "answer" : "answers"} to rate this
                          </td>
                        ) : (
                          <>
                            <td class="m">
                              <span class="meter">
                                <i style={{ width: `${percent}%` }} />
                              </span>
                            </td>
                            <td class="w">
                              {word} <b>{percent}%</b>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {untouched.length > 0 && (
                  <details class="rest">
                    <summary>
                      {untouched.length} {untouched.length === 1 ? "topic" : "topics"} not started
                    </summary>
                    <p>{untouched.map((t) => t.name).join(", ")}</p>
                  </details>
                )}
              </>
            ) : (
              <>
                <p class="lede">Do a session and your topics are listed here, weakest first.</p>
                <button type="button" class="btn" onClick={() => app.begin()}>
                  Start today's session
                </button>
              </>
            )}
          </section>

          {started && (
            <section>
              <h2>Missed most</h2>
              {missed.length ? (
                <ul class="missed count">
                  {missed.slice(0, MISSED_SHOWN).map(({ card, wrong, answers }) => (
                    <li key={card.id} data-deck={card.deck}>
                      <b>{card.term}</b>
                      <span>{card.definition}</span>
                      <em>
                        Missed {wrong} of {answers}
                      </em>
                    </li>
                  ))}
                </ul>
              ) : (
                <p class="lede">{cards.some((c) => app.records.get(c.id)?.wrong) ? "Nothing to show. Every card you've missed has since been learnt." : "Nothing missed yet."}</p>
              )}
              {weak.length > 0 && (
                <div class="pair">
                  <button type="button" class="btn" onClick={practise("cards")}>
                    Practise weak spots<kbd>W</kbd>
                  </button>
                  <button type="button" class="btn quiet" onClick={practise("quiz")}>
                    Quiz me on them<kbd>Q</kbd>
                  </button>
                </div>
              )}
            </section>
          )}

          <Flagged app={app} />
          <Move app={app} />
        </div>
      </main>
    </Page>
  );
}

function Flagged({ app }: { app: App }) {
  const [copied, setCopied] = useState("");
  const flagged = app.flags.map((id) => cardById.get(id)).filter((c) => !!c);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(flagged.map((c) => `${c.term}: ${c.definition}`).join("\n"));
      setCopied("Copied.");
    } catch {
      setCopied("This browser wouldn't copy it. Take a screenshot instead.");
    }
  };
  return (
    <section class="flagged">
      <h2>Flagged cards</h2>
      {flagged.length ? (
        <>
          <ul class="missed count">
            {flagged.map((c) => (
              <li key={c.id} data-deck={c.deck}>
                <b>{c.term}</b>
                <span>{c.definition}</span>
                <button type="button" class="text" onClick={() => app.toggleFlag(c.id)} aria-label={`Remove the flag from ${c.term}`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div class="pair">
            <button type="button" class="btn quiet" onClick={() => void copy()}>
              Copy as a list
            </button>
            <button type="button" class="btn quiet" onClick={() => app.practiseFrom({ ...EVERYTHING, pool: "flagged" }, "cards")}>
              Practise these
            </button>
          </div>
          <p role="status">{copied}</p>
        </>
      ) : (
        <p class="lede">If a card looks wrong or unclear, flag it from its answer. It's listed here to copy and send.</p>
      )}
    </section>
  );
}

function Move({ app }: { app: App }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [saved, setSaved] = useState("");
  const name = `anatomy-progress-${dayKey(app.time)}`;
  // Phones only let certain kinds of file be shared, and .txt is one of them. Import reads either.
  const file = () => new File([app.exported()], `${name}.txt`, { type: "text/plain" });
  const canShare = !!navigator.canShare?.({ files: [new File([""], "a.txt", { type: "text/plain" })] });

  const save = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([app.exported()], { type: "application/json" }));
    a.download = `${name}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    setSaved(`Saved as ${name}.json. Open this page on the other device and choose that file.`);
  };
  const share = () => {
    navigator.share({ files: [file()] }).catch((e: Error) => {
      if (e.name !== "AbortError") setSaved("Couldn't share it. Save the file instead.");
    });
  };
  const bringIn = (raw: string) => {
    const r = app.importProgress(raw);
    if (r === null) return setResult("That isn't a progress file, so nothing has changed.");
    if (r === "newer") return setResult("That file is from a newer version. Open the app here while online so it can update, then try again.");
    setText("");
    setResult(
      r.brought || r.flagged || !r.kept
        ? `Brought in ${r.brought || !r.flagged ? cardsWord(r.brought) : `${r.flagged} ${r.flagged === 1 ? "flag" : "flags"}`}.${r.kept ? ` ${cardsWord(r.kept)} already had the same or a more recent answer here, so ${r.kept === 1 ? "it was" : "they were"} left alone.` : ""}`
        : "Everything in that file is already here.",
    );
  };
  return (
    <section class="move">
      <h2>Move your progress</h2>
      <p>To use your phone and laptop together, save a file on one and bring it in on the other. Nothing is replaced: for each card, the latest answer wins.</p>
      <div class="pair">
        <button type="button" class="btn quiet" disabled={!app.records.size && !app.flags.length} onClick={save}>
          Save to a file
        </button>
        {canShare && (
          <button type="button" class="btn quiet" disabled={!app.records.size && !app.flags.length} onClick={share}>
            Send it
          </button>
        )}
      </div>
      <p role="status">{saved}</p>
      <h3>Bring progress in</h3>
      <p>This also takes the file from the old app.</p>
      <label class="file btn quiet">
        Choose a file
        <input
          type="file"
          accept=".json,.txt,application/json,text/plain"
          onChange={async (e) => {
            const input = e.currentTarget;
            const chosen = input.files?.[0];
            if (chosen) bringIn(await chosen.text());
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
  );
}
