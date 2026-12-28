import { useLayoutEffect, useRef } from "preact/hooks";
import type { App } from "../app";
import { onBody, placeOf } from "../atlas/anatomy";
import type { Card } from "../content";
import { AtlasIcon, Cross, Next } from "../icons";
import { Words } from "../Look";
import { change } from "../motion";
import { pictures } from "../Plate";
import { Answer, Art, FlagButton } from "./Session";

const LEVEL = ["Not met yet", "Met", "Learnt"];
export const Level = ({ app, id, words }: { app: App; id: string; words?: boolean }) => {
  const l = app.level(id);
  return (
    <span class={`level l${l}`}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" />
        {l === 2 && <path d="M4.8 8.300l2.200 2.200 4.200-4.600" />}
      </svg>
      <span class={words ? "" : "sr"}>{LEVEL[l]}</span>
    </span>
  );
};

/** One card, opened over its guide. It grows out of the tile that was tapped, and its neighbours are a swipe away. */
export function CardSheet({ app, card, list, open, close }: { app: App; card: Card; list: Card[]; open: (c: Card) => void; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const at = list.indexOf(card);
  const start = useRef<[number, number] | null>(null);
  useLayoutEffect(() => box.current!.showModal(), []);
  useLayoutEffect(() => {
    box.current!.querySelector(".body")!.scrollTo(0, 0);
    box.current!.querySelector("h2")!.focus({ preventScroll: true });
  }, [card.id]);
  const go = (by: number) => {
    const c = list[at + by];
    if (c) change(() => open(c), null, by > 0 ? "next" : "previous");
  };
  return (
    <dialog
      class="card-sheet"
      ref={box}
      aria-label={card.term}
      data-deck={card.deck}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // Chrome shuts it without asking if Escape or Back comes twice with no tap in between.
      onClose={(e) => e.currentTarget.isConnected && close()}
      onClick={(e) => e.target === e.currentTarget && close()}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
        if (e.key.toLowerCase() === "f" && !e.repeat) app.toggleFlag(card.id);
      }}
      onTouchStart={(e) => (start.current = e.touches.length > 1 ? null : [e.touches[0]!.clientX, e.touches[0]!.clientY])}
      onTouchEnd={(e) => {
        const s = start.current;
        const t = e.changedTouches[0]!;
        if (s && Math.abs(t.clientX - s[0]) > 60 && Math.abs(t.clientY - s[1]) < 50) go(t.clientX < s[0] ? 1 : -1);
      }}
    >
      <div class="body">
        {pictures[card.id] ? (
          <Art card={card} />
        ) : (
          <div class="art none" data-grow="" />
        )}
        <div class="words">
          <Level app={app} id={card.id} words />
          <h2 tabIndex={-1}>{card.term}</h2>
          {card.full && <p class="full">{card.full}</p>}
          <p class="q">
            <Words t={card.definition} />
          </p>
          <Answer card={card} />
          <div class="links">
            {onBody(card.id) && (
              <button type="button" class="chip" onClick={() => app.go("atlas", { args: [placeOf(card.id)?.id ?? "shoulder", card.id] })}>
                <AtlasIcon />
                See it in the atlas
              </button>
            )}
            <FlagButton app={app} card={card} />
          </div>
        </div>
      </div>
      <button type="button" class="round shut" onClick={close} aria-label="Close">
        <Cross />
      </button>
      <div class="pager">
        <button type="button" class="round prev" disabled={at < 1} onClick={() => go(-1)} aria-label="Previous card">
          <Next />
        </button>
        <span>
          {at + 1} of {list.length}
        </span>
        <button type="button" class="round" disabled={at > list.length - 2} onClick={() => go(1)} aria-label="Next card">
          <Next />
        </button>
      </div>
    </dialog>
  );
}
