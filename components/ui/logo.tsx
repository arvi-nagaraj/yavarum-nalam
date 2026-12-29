"use client";

import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";

/** The kolam beside the app's name. */
export function Logo() {
  const { app } = usePhrases();

  return (
    <span lang="en" className="body-strong inline-flex items-center gap-3 whitespace-nowrap">
      <span className="flex-none text-action">
        <KolamMark size={32} />
      </span>
      {app.name}
    </span>
  );
}
