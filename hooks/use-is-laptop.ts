"use client";

import { useSyncExternalStore } from "react";

// The same width as --breakpoint-laptop in app/globals.css.
const LAPTOP_WIDTH = "(min-width: 900px)";

/** For something a phone must not even load. To only hide a thing, use the "laptop:" classes. */
export function useIsLaptop() {
  return useSyncExternalStore(
    watchWidth,
    () => window.matchMedia(LAPTOP_WIDTH).matches,
    () => false,
  );
}

function watchWidth(onChange: () => void) {
  const width = window.matchMedia(LAPTOP_WIDTH);
  width.addEventListener("change", onChange);

  return () => width.removeEventListener("change", onChange);
}
