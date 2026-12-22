import { flushSync } from "preact/compat";

const still = matchMedia("(prefers-reduced-motion: reduce)");
export const reduced = () => still.matches;

/**
 * Changes what's on screen with one flowing movement. The thing that was tapped, `from`, turns into the part of the
 * new screen marked data-grow. The browser takes a picture of the old screen and moves between the two, so nothing
 * has to be drawn twice. Where that isn't supported, or motion is turned down, the change is instant.
 */
export function change(update: () => void, from?: Element | null, kind = "") {
  const now = () => flushSync(update);
  if (still.matches || !document.startViewTransition || document.visibilityState !== "visible") return now();
  const grown = from?.matches("[data-growable]") ? from : from?.querySelector("[data-growable]");
  document.querySelectorAll<HTMLElement>("[data-grow]").forEach((e) => (e.style.viewTransitionName = grown ? "none" : ""));
  if (grown instanceof HTMLElement || grown instanceof SVGElement) grown.style.viewTransitionName = "grow";
  document.documentElement.dataset.move = kind;
  const t = document.startViewTransition(() => {
    now();
    if (grown instanceof HTMLElement || grown instanceof SVGElement) grown.style.viewTransitionName = "";
  });
  // A second tap cuts the first movement short, which isn't an error.
  t.ready.catch(() => {});
  t.updateCallbackDone.catch((e: unknown) => console.error(e));
  void t.finished.finally(() => {
    if (document.documentElement.dataset.move === kind) delete document.documentElement.dataset.move;
  });
}

const SWIFT = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Turns a card over. The other side is put in place half way, when the card is edge on. */
export function flip(card: HTMLElement | null, update: () => void) {
  if (!card || reduced()) return update();
  const first = card.animate([{ transform: "perspective(1400px) rotateY(0)" }, { transform: "perspective(1400px) rotateY(-90deg) scale(0.96)" }], { duration: 130, easing: "ease-in", fill: "forwards" });
  let done = false;
  const turn = () => {
    if (done) return;
    done = true;
    flushSync(update);
    first.cancel();
    card.animate([{ transform: "perspective(1400px) rotateY(90deg) scale(0.96)" }, { transform: "perspective(1400px) rotateY(0)" }], { duration: 300, easing: SWIFT });
  };
  first.onfinish = turn;
  // Animations stop in a hidden tab, and the answer still has to arrive.
  setTimeout(turn, 260);
}

/** Sends a copy of a card off to one side while the next one is already in place underneath. */
export function deal(card: HTMLElement | null, side: -1 | 1) {
  if (!card || reduced()) return;
  const r = card.getBoundingClientRect();
  const copy = card.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("dealt", side > 0 ? "knew" : "missed-it");
  for (const e of copy.querySelectorAll("[id]")) e.removeAttribute("id");
  Object.assign(copy.style, { position: "fixed", left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", zIndex: "5", pointerEvents: "none" });
  document.body.append(copy);
  copy.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${side * 115}%, 4%) rotate(${side * 9}deg)`, opacity: 0.6 }], { duration: 340, easing: "cubic-bezier(0.4, 0, 0.7, 0.4)" }).onfinish = () => copy.remove();
  setTimeout(() => copy.remove(), 600);
}
