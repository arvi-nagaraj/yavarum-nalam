"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { SideNav } from "@/components/ui/side-nav";
import { TabBar } from "@/components/ui/tab-bar";

/** The menu with the open page marked. Only the browser knows which page that is. */
export function Menu({ place }: { place: "bottom" | "left" }) {
  const openSection = useSelectedLayoutSegment();

  return place === "left" ? (
    <SideNav openSection={openSection} />
  ) : (
    <TabBar openSection={openSection} />
  );
}
