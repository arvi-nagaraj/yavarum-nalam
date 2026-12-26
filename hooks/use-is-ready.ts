"use client";

import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

/** False until the page's code has loaded. A tap before that would be lost without a sign. */
export function useIsReady() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
