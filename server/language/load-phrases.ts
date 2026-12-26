// Gives all the words in one language. Sarvam translates them from the English ones, with
// `npm run translate`, so the other files are never written by hand.

import { phrases as english } from "@/shared/phrases/en";
import hindi from "@/shared/phrases/hi.json";
import kannada from "@/shared/phrases/kn.json";
import tamil from "@/shared/phrases/ta.json";
import type { Language } from "@/shared/languages";
import type { Phrases } from "@/shared/phrases/phrases";

const ALL_PHRASES: Record<Language, Phrases> = {
  en: english,
  ta: { ...tamil, language: "ta" },
  kn: { ...kannada, language: "kn" },
  hi: { ...hindi, language: "hi" },
};

export function loadPhrases(language: Language) {
  return ALL_PHRASES[language];
}
