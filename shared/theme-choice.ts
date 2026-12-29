// Light or dark, when someone chooses it. Until then, the app follows the phone or laptop.

/** Sent to the window after a new choice, because "storage" reaches only the other tabs. */
export const THEME_CHANGED = "theme-changed";

/** The theme script reads this name too. */
const STORAGE_NAME = "theme";

/** Choosing what the phone already has forgets the choice, so the app follows the phone again. */
export function switchTheme() {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  const phoneTheme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  try {
    if (theme === phoneTheme) {
      localStorage.removeItem(STORAGE_NAME);
    } else {
      localStorage.setItem(STORAGE_NAME, theme);
    }
  } catch {
    // Nothing can be remembered in this browser, so it keeps following the phone.
  }

  window.dispatchEvent(new Event(THEME_CHANGED));
}
