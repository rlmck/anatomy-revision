/**
 * What makes this feel like an app and not a web page. The page itself never scrolls: only the box inside it does, so
 * the bars can't move, nothing stretches and pulling down doesn't reload. The styles that go with it are in style.css.
 */
export const box = document.getElementById("app")!;
/** To the top of a new screen, or to where it was left. An address can also ask for one thing on it, marked data-land, which is brought to the middle. */
export function scrollTop(y = 0) {
  const land = y ? null : box.querySelector("[data-land]");
  if (land) land.scrollIntoView({ block: "center" });
  else box.scrollTo(0, y);
}

/**
 * A picture gives up a little of its height if that's all it takes to fit the screen, so nothing scrolls by a few
 * pixels for no reason. `data-give` says how much it can spare, and the styles take --give off its height.
 */
function fit() {
  const picture = box.querySelector<HTMLElement>("[data-give]");
  if (!picture) return;
  const most = Number(picture.dataset.give);
  const over = () => box.scrollHeight - box.clientHeight;
  picture.style.removeProperty("--give");
  // A few goes, because one that keeps its shape loses a little more or less than it's asked for.
  let give = 0;
  for (let i = 0, left = over(); left > 0 && i < 6; i++, left = over()) {
    give += left + 1;
    if (give > most) break;
    picture.style.setProperty("--give", `${give}px`);
  }
  if (over() > 0) picture.style.removeProperty("--give");
}

export function startShell() {
  new MutationObserver(fit).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", fit);
  void document.fonts?.ready.then(fit);

  // Page Down and the arrows scroll whatever has focus, and the page has nothing to scroll.
  box.tabIndex = -1;
  addEventListener("keydown", (e) => {
    if (document.activeElement === document.body && ["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End", " "].includes(e.key)) box.focus({ preventScroll: true });
  }, true);

  // Pinching a trackpad arrives as a wheel with Ctrl. The real key still zooms, for anyone who needs it. The 3D body does its own.
  let ctrl = false;
  addEventListener("keydown", (e) => void (ctrl = e.ctrlKey), true);
  addEventListener("keyup", (e) => void (ctrl = e.ctrlKey), true);
  addEventListener("blur", () => void (ctrl = false));
  addEventListener("wheel", (e) => e.ctrlKey && !ctrl && e.preventDefault(), { passive: false });
  addEventListener("gesturestart", (e) => e.preventDefault()); // Safari's own name for a pinch

  // Holding a finger on a picture or a tab would offer to download it or open it in a new window.
  const typing = (e: Event) => !!(e.target as Element | null)?.closest?.("input, textarea");
  addEventListener("contextmenu", (e) => (e as PointerEvent).pointerType === "touch" && !typing(e) && e.preventDefault());
  addEventListener("dragstart", (e) => !typing(e) && e.preventDefault());
}
