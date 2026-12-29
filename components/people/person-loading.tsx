"use client";

import { useSyncExternalStore } from "react";
import { Loading } from "@/components/ui/loading";

const TABS = ["medicines", "health", "doctors"] as const;

/**
 * Shown before the person is known, whichever tab is opening. The tab comes from the address bar,
 * because usePathname would itself have to wait for the person's ID.
 */
export function PersonLoading() {
  const address = useSyncExternalStore(
    () => () => {},
    () => window.location.pathname,
    () => "",
  );

  return <Loading page={TABS.find((tab) => address.endsWith(`/${tab}`))} />;
}
