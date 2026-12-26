"use client";

import { createContext, use, type ReactNode } from "react";
import type { Phrases } from "@/shared/phrases/phrases";

const PhrasesContext = createContext<Phrases | null>(null);

/** Holds the words for the whole app. Only the chosen language is sent to the browser. */
export function PhrasesProvider({ phrases, children }: { phrases: Phrases; children: ReactNode }) {
  return <PhrasesContext value={phrases}>{children}</PhrasesContext>;
}

export function usePhrases() {
  const phrases = use(PhrasesContext);

  if (!phrases) {
    throw new Error("usePhrases needs a PhrasesProvider above it");
  }

  return phrases;
}
