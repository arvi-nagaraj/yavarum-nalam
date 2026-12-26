"use client";

import { useLayoutEffect } from "react";

/** High contrast wins when a phone asks for both. */
function setTheme() {
  const contrast = matchMedia("(prefers-contrast: more)");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  document.documentElement.dataset.theme = contrast.matches
    ? "contrast"
    : dark.matches
      ? "dark"
      : "light";
}

/** Runs before the page paints, so nobody sees a flash of the wrong theme. */
export function ThemeScript() {
  // The script runs only in a page sent by the server. If React builds the page again in the
  // browser, this puts the theme back. It also follows the phone when its settings change.
  useLayoutEffect(() => {
    const settings = ["(prefers-contrast: more)", "(prefers-color-scheme: dark)"].map((query) =>
      matchMedia(query),
    );
    setTheme();
    settings.forEach((setting) => setting.addEventListener("change", setTheme));

    return () => settings.forEach((setting) => setting.removeEventListener("change", setTheme));
  }, []);

  return (
    <script
      // React warns about a script it makes in the browser, because that one never runs.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `(${setTheme.toString()})()` }}
    />
  );
}
