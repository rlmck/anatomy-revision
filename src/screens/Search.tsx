import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { onBody, placeOf } from "../atlas/anatomy";
import { conditionById } from "../conditions";
import { cardById } from "../content";
import { find, type Found } from "../find";
import { wordById } from "../glossary";
import { jointById } from "../jointPages";
import { AtlasIcon, Book, Cross, Letters, Search as SearchIcon } from "../icons";
import { pictures, Plate } from "../Plate";

/** A condition borrows the picture of the part it affects. */
const picOf = (f: Found) => conditionById.get(f.id)?.pic ?? jointById.get(f.id)?.pic ?? wordById.get(f.id)?.pic ?? f.id;

const START = ["deltoid", "carpal tunnel", "heart", "hamstrings", "reflex", "C5"];

/** Finds any card, topic or part of the 3D body as it's typed. */
export function Search({ app }: { app: App }) {
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  const found = useMemo(() => find(text), [text]);
  useLayoutEffect(() => {
    const dialog = box.current!;
    dialog.showModal();
    input.current!.focus();
    // Closed properly, so that focus goes back to where it was.
    return () => dialog.close();
  }, []);
  useEffect(() => document.getElementById(`found-${at}`)?.scrollIntoView({ block: "nearest" }), [at]);
  const close = () => app.search(false);
  // The browser says so a moment after it has gone, and by then another may have been opened.
  const closed = (e: Event) => (e.currentTarget as HTMLElement).isConnected && close();

  const guide = (f: Found) => app.go("guide", { args: f.kind === "topic" ? [f.id] : [cardById.get(f.id)!.topic, f.id] });
  const atlas = (f: Found) => app.go("atlas", { args: [placeOf(f.id)?.id ?? "shoulder", f.id] });
  const open = (f: Found) => (f.kind === "word" ? app.go("glossary", { args: [f.id] }) : f.kind === "condition" || f.kind === "joint" || f.kind === "diagnose" ? app.go(f.kind, { args: f.id ? [f.id] : [] }) : f.kind !== "topic" && onBody(f.id) ? atlas(f) : guide(f));

  return (
    <dialog class="search" ref={box} aria-label="Search" onCancel={close} onClose={closed} onClick={(e) => e.target === e.currentTarget && close()}>
      <div class="sheet">
        <div class="field">
          <SearchIcon />
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterkeyhint="go"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            placeholder="Any muscle, bone, nerve or idea"
            aria-label="Search every card and part of the body"
            role="combobox"
            aria-expanded={found.length > 0}
            aria-controls="found"
            aria-activedescendant={found.length ? `found-${at}` : undefined}
            value={text}
            onInput={(e) => {
              setText(e.currentTarget.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setAt((n) => Math.min(found.length - 1, n + 1));
              else if (e.key === "ArrowUp") setAt((n) => Math.max(0, n - 1));
              else if (e.key === "Enter" && found[at]) open(found[at]!);
              else return;
              e.preventDefault();
            }}
          />
          <button type="button" class="round" onClick={close} aria-label="Close search">
            <Cross />
          </button>
        </div>
        {!text && (
          <div class="try">
            <p>Try</p>
            {START.map((s) => (
              <button key={s} type="button" class="chip" onClick={() => (setText(s), input.current!.focus())}>
                {s}
              </button>
            ))}
          </div>
        )}
        <p class="sr" role="status">
          {text && (found.length ? `${found.length} found` : "Nothing found")}
        </p>
        {text && !found.length && <p class="none">Nothing matches “{text}”. Try the start of the word.</p>}
        <ul id="found" role="listbox" aria-label="Results">
          {found.map((f, i) => (
            <li key={`${f.kind}${f.id}`} id={`found-${i}`} role="option" aria-selected={i === at} data-deck={f.deck} onClick={() => open(f)} onPointerMove={() => setAt(i)}>
              <span class="thumb">{pictures[picOf(f)] ? <Plate id={picOf(f)} alt="" /> : f.kind === "topic" ? pictures[`topic-${f.id}`] ? <Plate id={`topic-${f.id}`} alt="" /> : <Book /> : f.kind === "part" ? <AtlasIcon /> : f.kind === "word" ? <Letters /> : <Book />}</span>
              <span class="words">
                <b>{f.name}</b>
                <span>{f.about}</span>
              </span>
              <em>{f.kind === "condition" ? "Condition" : f.kind === "joint" ? "Joint" : f.kind === "diagnose" ? "Diagnose" : f.kind === "word" ? "Glossary" : f.kind !== "topic" && onBody(f.id) ? "Atlas" : "Guide"}</em>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
