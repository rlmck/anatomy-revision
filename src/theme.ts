/** Colours the phone's status bar to match the page, whichever theme or subject is showing. */
export function matchStatusBar() {
  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  const tag = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (tag && paper && tag.content !== paper) tag.content = paper;
}

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", matchStatusBar);

export const theme = () => document.documentElement.dataset.theme ?? "";

export function chooseTheme(t: string) {
  if (t) document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  try {
    if (t) localStorage.setItem("theme", t);
    else localStorage.removeItem("theme");
  } catch {
    // The choice still holds until the app is closed.
  }
  matchStatusBar();
}
