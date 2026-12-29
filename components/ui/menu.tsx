"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { SideNav } from "@/components/ui/side-nav";
import { TabBar } from "@/components/ui/tab-bar";
import type { ReactNode } from "react";

type MenuProps = {
  place: "bottom" | "left";
  /** On a phone it is on the Settings page. */
  signOut?: ReactNode;
};

/** The menu with the open page marked. Only the browser knows which page that is. */
export function Menu({ place, signOut }: MenuProps) {
  const openSection = useSelectedLayoutSegment();

  return place === "left" ? (
    <SideNav openSection={openSection} signOut={signOut} />
  ) : (
    <TabBar openSection={openSection} />
  );
}
