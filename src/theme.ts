const dark = () => (theme() ? theme() === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);

/**
 * Android colours the strip below the tabs from the manifest, which can only hold one colour. So there are two, the same
 * but for that colour. Chrome looks again about once a day, and puts the installed app right by itself.
 */
function matchManifest() {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const href = `${import.meta.env.BASE_URL}manifest${dark() ? "-dark" : ""}.webmanifest`;
  if (link && link.getAttribute("href") !== href) link.href = href;
}

/** Colours the phone's status bar to match the page, whichever theme or subject is showing. */
export function matchStatusBar() {
  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  const tag = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (tag && paper && tag.content !== paper) tag.content = paper;
}

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => (matchStatusBar(), matchManifest()));

export const theme = () => document.documentElement.dataset.theme ?? "";
matchManifest();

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
  matchManifest();
}
