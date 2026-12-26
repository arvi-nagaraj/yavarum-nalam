// The languages the app can show and speak. Each name and greeting stays in its own language.

import { z } from "zod";

export const LANGUAGES = ["ta", "kn", "hi", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const languageSchema = z.enum(LANGUAGES);

/** Used only until someone chooses. */
export const FALLBACK_LANGUAGE: Language = "en";

type LanguageDetails = {
  name: string;
  /** For Sarvam. */
  englishName: string;
  greeting: string;
  isBeta: boolean;
};

export const languageDetails: Record<Language, LanguageDetails> = {
  ta: { name: "தமிழ்", englishName: "Tamil", greeting: "நலமா?", isBeta: false },
  // Beta until a fluent speaker has read every word.
  kn: { name: "ಕನ್ನಡ", englishName: "Kannada", greeting: "ಚೆನ್ನಾಗಿದ್ದೀರಾ?", isBeta: true },
  hi: { name: "हिन्दी", englishName: "Hindi", greeting: "आप कैसे हैं?", isBeta: true },
  en: { name: "English", englishName: "English", greeting: "Are you well?", isBeta: false },
};
