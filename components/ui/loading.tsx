"use client";

import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";
import type { Phrases } from "@/shared/phrases/phrases";

export type LoadingPage = keyof Phrases["loadingPages"];

/** Fills the place of a page, or part of one, until it is ready. */
export function Loading({ page }: { page?: LoadingPage }) {
  const { loadingPages, states } = usePhrases();

  return (
    <div role="status" className="yn-loading">
      <KolamMark isDrawing size={72} />
      <p className="body yn-muted">{page ? loadingPages[page] : states.loading}</p>
    </div>
  );
}
