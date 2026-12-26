"use client";

import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";

/** Fills the place of a page, or part of one, until it is ready. */
export function Loading() {
  const phrases = usePhrases();
  return (
    <div role="status" className="yn-loading">
      <KolamMark isDrawing size={72} />
      <p className="body yn-muted">{phrases.states.loading}</p>
    </div>
  );
}
