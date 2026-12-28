import { useId, useState } from "preact/hooks";
import { pickOut, type Word } from "./glossary";
import { pictures, plateUrl } from "./Plate";
import { box } from "./shell";

const CLOSE = 1.9;
/** Where one side of a picture starts, so that a point in it is as near the middle as it can be. All are shares of the square it's seen through. */
const start = (at: number, size: number) => Math.min(0, Math.max(1 - size, 0.5 - at * size));
const share = (n: number) => `${n * 100}%`;

/** A word's picture, close up, with a dot on the thing itself unless it's already coloured. The word is beside it, so it needs no words of its own. */
export function Shot({ word }: { word: Word }) {
  const p = pictures[word.pic!]!;
  const { at } = word;
  const [w, h] = at ? [(CLOSE * p.w) / p.h, CLOSE] : [1, 1];
  const [x, y] = at ? [start(at[0], w), start(at[1], h)] : [0, 0];
  return (
    <span class="shot" data-growable="" data-deck={word.deck}>
      <img class="pic" src={plateUrl(p.f)} width={p.w} height={p.h} alt="" loading="lazy" decoding="async" style={at && { width: share(w), height: share(h), left: share(x), top: share(y) }} />
      {at && word.dot && <i style={{ left: share(x + at[0] * w), top: share(y + at[1] * h) }} />}
    </span>
  );
}

/** A question is on screen, so there's no way out of it to the glossary. */
const asking = () => /^#\/(session|round)/.test(location.hash);

function Look({ word, as }: { word: Word; as: string }) {
  const id = useId();
  // Its picture is only fetched once it's asked for.
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* The tap belongs to the word, not to whatever the sentence sits in. */}
      <button type="button" class="word-look" popovertarget={id} onClick={(e) => e.stopPropagation()}>
        {as}
      </button>
      <span id={id} popover="auto" class="looked" onBeforeToggle={(e) => setOpen(e.newState === "open")} onClick={(e) => e.stopPropagation()}>
        {open && word.pic && <Shot word={word} />}
        <span class="meant">
          <b>{word.name}</b>
          {word.plural && <i>plural {word.plural}</i>}
          <span>{word.means}</span>
        </span>
        {!asking() && (
          // Kept so that coming back finds the same place, as App.go does.
          <a href={`#/glossary/${word.id}`} onClick={() => history.replaceState({ y: box.scrollTop }, "")}>
            Open the glossary
          </a>
        )}
      </span>
    </>
  );
}

/** A sentence in which any word from the glossary can be tapped for its meaning. Never use it in a question, or where an answer is covered. */
export const Words = ({ t }: { t: string }) => <>{pickOut(t).map((x, i) => (typeof x === "string" ? x : <Look key={i} {...x} />))}</>;
