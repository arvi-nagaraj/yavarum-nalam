"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { AskLink } from "@/components/ui/ask-link";
import { SideNav } from "@/components/ui/side-nav";
import { TabBar } from "@/components/ui/tab-bar";

/** The menu with the open page marked. Only the browser knows which page that is. */
export function Menu({ place }: { place: "bottom" | "left" | "corner" }) {
  const openSection = useSelectedLayoutSegment();

  if (place === "corner") {
    // Ask has its own large microphone.
    return openSection === "ask" ? null : <AskLink />;
  }

  return place === "left" ? (
    <SideNav openSection={openSection} />
  ) : (
    <TabBar openSection={openSection} />
  );
}
