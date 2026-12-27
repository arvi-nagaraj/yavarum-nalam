// The colours someone can choose. Each phone or laptop remembers its own.
// The values are in styles/tokens.json.

export const COLOR_CHOICES = ["neem", "lotus", "oxide"] as const;

export type ColorChoice = (typeof COLOR_CHOICES)[number];

/** Sent to the window after a new choice, because "storage" reaches only the other tabs. */
export const COLOR_CHANGED = "color-changed";

/** The theme script reads this name too. */
const STORAGE_NAME = "color";

export function readColorChoice(): ColorChoice {
  try {
    const saved = localStorage.getItem(STORAGE_NAME);
    return COLOR_CHOICES.find((choice) => choice === saved) ?? "neem";
  } catch {
    return "neem";
  }
}

export function saveColorChoice(choice: ColorChoice) {
  try {
    localStorage.setItem(STORAGE_NAME, choice);
  } catch {
    // Nothing can be remembered in this browser, so the usual colours stay.
  }

  window.dispatchEvent(new Event(COLOR_CHANGED));
}
