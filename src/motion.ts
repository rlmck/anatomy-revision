import { flushSync } from "preact/compat";

const still = matchMedia("(prefers-reduced-motion: reduce)");
export const reduced = () => still.matches;

/** Turning one screen into another crashes the WebKit that Playwright runs. Until it's been seen to work in Safari itself, screens there change at once. */
const canChange = !!document.startViewTransition && !navigator.vendor.startsWith("Apple");

/** What a movement has put off for a moment. Pressing a key does it straight away, so quick fingers never lose one. */
let putOff: (() => void) | null = null;
let moving: ViewTransition | null = null;
export const settle = () => putOff?.();

// While one screen turns into another, the browser covers the page with a picture of it, and a tap would land on that.
// So a tap ends the movement and is then passed on to whatever is really there.
addEventListener("keydown", settle, true);
addEventListener("pointerdown", () => moving?.skipTransition(), true);
addEventListener(
  "click",
  (e) => {
    if (e.target !== document.documentElement || !e.isTrusted) return;
    const tap = () => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("a, button, label, input, summary, [role=button]")?.click();
    if (moving) void moving.finished.then(tap);
    else tap();
  },
  true,
);

// A double tap where one button gives way to another would press both: show an answer and rate it, or move on and answer
// the next question unread. The second tap only counts if it's on the same button, as in a quick game of Blitz, or in the
// same data-quick, where one choice slides up as another is taken. On a flashcard it would turn it straight back over. The browser's own count of taps isn't used, because
// Chrome on Android may not keep one.
const DOUBLE_MS = 400;
const DOUBLE_PX = 40;
let pressed = { on: null as Element | null, at: -DOUBLE_MS, x: 0, y: 0 };
addEventListener(
  "click",
  (e) => {
    const button = (e.target as Element).closest("a, button, label, .face, [role=button]");
    const on = button?.closest("[data-quick]") ?? button;
    // A key, a screen reader or the app itself gives no count of taps, and never presses twice by accident.
    if (!on || !e.detail) return;
    const twice = e.timeStamp - pressed.at < DOUBLE_MS && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < DOUBLE_PX;
    if (twice && (on !== pressed.on || on.matches(".face"))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    } else pressed = { on, at: e.timeStamp, x: e.clientX, y: e.clientY };
  },
  true,
);

/**
 * Changes what's on screen with one flowing movement. The thing that was tapped, `from`, turns into the part of the
 * new screen marked data-grow. The browser takes a picture of the old screen and moves between the two, so nothing
 * has to be drawn twice. Where that isn't supported, or motion is turned down, the change is instant.
 * `after` runs once the new screen is in place, for anything that depends on its size or what's on it.
 */
export function change(update: () => void, from?: Element | null, kind = "", after?: () => void) {
  let done = false;
  const now = () => {
    if (done) return;
    done = true;
    if (putOff === now) putOff = null;
    flushSync(update);
    after?.();
  };
  settle();
  if (still.matches || !canChange || document.visibilityState !== "visible") return now();
  const grown = from?.matches("[data-growable]") ? from : from?.querySelector("[data-growable]");
  document.querySelectorAll<HTMLElement>("[data-grow]").forEach((e) => (e.style.viewTransitionName = grown ? "none" : ""));
  if (grown instanceof HTMLElement || grown instanceof SVGElement) grown.style.viewTransitionName = "grow";
  document.documentElement.dataset.move = kind;
  putOff = now;
  const t = (moving = document.startViewTransition(() => {
    now();
    if (grown instanceof HTMLElement || grown instanceof SVGElement) grown.style.viewTransitionName = "";
  }));
  // A second tap cuts the first movement short, which isn't an error.
  t.ready.catch(() => {});
  t.updateCallbackDone.catch((e: unknown) => console.error(e));
  void t.finished.finally(() => {
    // By now another one may have begun, even one of the same kind.
    if (moving !== t) return;
    moving = null;
    delete document.documentElement.dataset.move;
  });
}

/** A card moving while the whole screen is moving is too much to follow. */
const busy = () => reduced() || !!moving;

const SWIFT = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Turns a card over. The other side is put in place half way, when the card is edge on. */
export function flip(card: HTMLElement | null, update: () => void) {
  if (!card || busy()) return update();
  const first = card.animate([{ transform: "perspective(1400px) rotateY(0)" }, { transform: "perspective(1400px) rotateY(-90deg) scale(0.96)" }], { duration: 130, easing: "ease-in", fill: "forwards" });
  settle();
  let done = false;
  const turn = () => {
    if (done) return;
    done = true;
    if (putOff === turn) putOff = null;
    flushSync(update);
    first.cancel();
    card.animate([{ transform: "perspective(1400px) rotateY(90deg) scale(0.96)" }, { transform: "perspective(1400px) rotateY(0)" }], { duration: 300, easing: SWIFT });
  };
  putOff = turn;
  first.onfinish = turn;
  // Animations stop in a hidden tab, and the answer still has to arrive.
  setTimeout(turn, 260);
}

/** Sends a copy of a card off to one side while the next one is already in place underneath. */
export function deal(card: HTMLElement | null, side: -1 | 1) {
  if (!card || busy()) return;
  const r = card.getBoundingClientRect();
  const copy = card.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("dealt", side > 0 ? "knew" : "missed-it");
  for (const e of copy.querySelectorAll("[id], [data-grow]")) {
    e.removeAttribute("id");
    e.removeAttribute("data-grow");
  }
  Object.assign(copy.style, { position: "fixed", left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", zIndex: "5", pointerEvents: "none" });
  // It leaves from the end of the page, inside empty copies of what it sat in, so it keeps its look.
  let outer: HTMLElement = copy;
  for (let e = card.parentElement; e && e !== document.body; e = e.parentElement) {
    const shell = document.createElement("div");
    shell.className = e.className;
    if (e.dataset.deck) shell.dataset.deck = e.dataset.deck;
    shell.style.display = "contents";
    shell.append(outer);
    outer = shell;
  }
  outer.setAttribute("aria-hidden", "true");
  document.body.append(outer);
  // Being new to the page, the copy would draw its pointer all over again on the way out.
  for (const a of copy.getAnimations({ subtree: true })) a.cancel();
  copy.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${side * 115}%, 4%) rotate(${side * 9}deg)`, opacity: 0.6 }], { duration: 340, easing: "cubic-bezier(0.4, 0, 0.7, 0.4)" }).onfinish = () => outer.remove();
  setTimeout(() => outer.remove(), 600);
}
