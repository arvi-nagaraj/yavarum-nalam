"use client";

import { useLayoutEffect } from "react";
import { COLOR_CHANGED } from "@/shared/color-choice";

/**
 * High contrast wins when a phone asks for both. This runs as text inside the page, so it can't use
 * anything from outside itself.
 */
function setTheme() {
  const root = document.documentElement;
  const contrast = matchMedia("(prefers-contrast: more)");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  let theme = dark.matches ? "dark" : "light";

  try {
    theme = localStorage.getItem("theme") ?? theme;
    root.dataset.color = localStorage.getItem("color") ?? "neem";
  } catch {
    // A browser that blocks storage keeps the usual colours.
  }

  root.dataset.theme = contrast.matches ? "contrast" : theme;
}

/** The bar around the page can't read CSS, so it is given the header colour that is in use. */
function matchBrowserBar() {
  const header = getComputedStyle(document.documentElement).getPropertyValue("--header");
  document
    .querySelectorAll<HTMLMetaElement>("meta[name=theme-color]")
    .forEach((meta) => (meta.content = header));
}

function refreshTheme() {
  setTheme();
  matchBrowserBar();
}

/** Runs before the page paints, so nobody sees a flash of the wrong theme. */
export function ThemeScript() {
  // The script runs only in a page sent by the server. If React builds the page again in the
  // browser, this puts the theme back. It also follows the phone when its settings change, and the
  // colour or theme someone chooses, here or in another tab.
  useLayoutEffect(() => {
    const settings = ["(prefers-contrast: more)", "(prefers-color-scheme: dark)"].map((query) =>
      matchMedia(query),
    );
    refreshTheme();
    settings.forEach((setting) => setting.addEventListener("change", refreshTheme));
    window.addEventListener("storage", refreshTheme);
    window.addEventListener(COLOR_CHANGED, refreshTheme);

    return () => {
      settings.forEach((setting) => setting.removeEventListener("change", refreshTheme));
      window.removeEventListener("storage", refreshTheme);
      window.removeEventListener(COLOR_CHANGED, refreshTheme);
    };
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
