import type { Language } from "@/shared/languages";

/** The letters each language is written in. */
export const SCRIPTS: Record<Language, RegExp> = {
  en: /\p{Script=Latin}/u,
  ta: /\p{Script=Tamil}/u,
  kn: /\p{Script=Kannada}/u,
  hi: /\p{Script=Devanagari}/u,
};
