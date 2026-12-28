import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { type Card, cardById } from "../content";
import { find } from "../find";
import { glossary, glossarySources, groupOf, type Word, wordById } from "../glossary";
import { useFocus, useKeys } from "../hooks";
import { Back, Cross, Search } from "../icons";
import { Shot } from "../Look";
import { change } from "../motion";
import { box, scrollTop } from "../shell";
import { lower, some } from "../words";
import { CardSheet } from "./CardSheet";
import { Sources } from "./Conditions";
import { Page } from "./Root";

function Entry({ word, on, open }: { word: Word; on: boolean; open: (c: Card, from: Element) => void }) {
  const card = cardById.get(word.card ?? "");
  const row = useRef<HTMLLIElement>(null);
  const show = (c: Card) => open(c, row.current!);
  return (
    <li ref={row} id={`word-${word.id}`} class={on ? "on" : undefined} data-deck={word.deck} data-land={on ? "" : undefined}>
      <div>
        <h3>
          {card ? (
            <button type="button" onClick={() => show(card)}>
              {word.name}
            </button>
          ) : (
            word.name
          )}
          {word.plural && <span>plural {word.plural}</span>}
        </h3>
        <p>{word.means}</p>
        {word.see.length > 0 && (
          <p class="see">
            See{" "}
            {word.see.map((id, i) => (
              <>
                {i > 0 && (i === word.see.length - 1 ? " and " : ", ")}
                <button type="button" onClick={() => show(cardById.get(id)!)}>
                  {lower(cardById.get(id)!.term)}
                </button>
              </>
            ))}
          </p>
        )}
      </div>
      {word.pic && <Shot word={word} />}
    </li>
  );
}

/** What the words mean, a few kinds at a time. A word that a card explains already has that card's meaning and opens it. */
export function Glossary({ app }: { app: App }) {
  const asked = app.args[0] ?? "";
  const group = groupOf(asked) ?? glossary[0]!;
  const [text, setText] = useState("");
  const [open, setOpen] = useState<Card | null>(null);
  const heading = useFocus<HTMLHeadingElement>("glossary");
  const from = useRef<Element | null>(null);
  const found = useMemo(() => find(text, 40, (f) => wordById.has(f.id) || glossaryCards.has(f.id)).map((f) => wordById.get(f.id) ?? glossaryCards.get(f.id)!), [text]);
  const looking = !!text.trim();
  const count = found.length ? `${some(found.length, "word")} found` : "Nothing found";
  const words = looking ? found : group.words;
  useKeys(open ? {} : { Escape: () => app.go("guides") });
  // On the way to a word, the app brings it to the middle of the screen. Opened afresh at its address, nothing has yet.
  useLayoutEffect(() => {
    setText("");
    if (!box.scrollTop) scrollTop();
  }, [app.args]);
  const pick = (id: string) => {
    setText("");
    app.go("glossary", { args: [id], replace: true });
  };
  const show = (c: Card, row: Element) => {
    from.current = document.activeElement;
    change(() => setOpen(c), row, "card");
  };
  const shut = () => change(() => setOpen(null), null, "shut", () => (from.current as HTMLElement | null)?.focus({ preventScroll: true }));
  return (
    <Page app={app} name="glossary">
      <main>
        <header>
          <div class="head">
            <a
              href="#/guides"
              class="round"
              aria-label="Back to Guides"
              onClick={(e) => {
                e.preventDefault();
                app.go("guides");
              }}
            >
              <Back />
            </a>
            <h1 ref={heading} tabIndex={-1}>
              Glossary
            </h1>
          </div>
          <div class="field">
            <Search />
            <input
              type="text"
              inputMode="search"
              enterkeyhint="search"
              autocomplete="off"
              autocapitalize="off"
              spellcheck={false}
              placeholder="Find a word"
              aria-label="Find a word"
              value={text}
              onInput={(e) => setText(e.currentTarget.value)}
              onKeyDown={(e) => e.key === "Escape" && setText("")}
            />
            {text && (
              <button type="button" class="round" aria-label="Clear" onClick={() => setText("")}>
                <Cross />
              </button>
            )}
          </div>
          <fieldset class="kinds">
            <legend class="sr">Kinds of word</legend>
            {glossary.map((g) => (
              <label key={g.id}>
                <input type="radio" name="kind" checked={!looking && g === group} onChange={() => pick(g.id)} />
                <span>{g.name}</span>
              </label>
            ))}
          </fieldset>
        </header>
        <section>
          <h2>{looking ? count : group.h}</h2>
          <p class="sr" role="status">
            {looking && count}
          </p>
          {looking && !found.length && <p class="lede">Nothing here matches “{text}”. Try the start of the word.</p>}
          <ul class="meanings">
            {words.map((x) => (
              <Entry key={x.id} word={x} on={!looking && x.id === asked} open={show} />
            ))}
          </ul>
          {words.some((x) => x.src.length > 0) && (
            <details class="rest">
              <summary>Where these meanings come from</summary>
              <Sources from={words} pages={glossarySources} />
            </details>
          )}
        </section>
      </main>
      {open && <CardSheet app={app} card={open} list={[open]} open={setOpen} close={shut} />}
    </Page>
  );
}

/** Words explained by a card, by the id of that card. */
const glossaryCards = new Map(glossary.flatMap((g) => g.words.flatMap((w) => (w.card ? [[w.card, w] as const] : []))));
