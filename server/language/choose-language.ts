// Which language to show: the one a person chose, or else the first one their browser asks for.

import { FALLBACK_LANGUAGE, languageSchema } from "@/shared/languages";

export const LANGUAGE_COOKIE = "language";

export function chooseLanguage(savedLanguage: string | undefined, browserLanguages: string | null) {
  const choices = [savedLanguage, ...(browserLanguages ?? "").split(",")];
  const known = choices.flatMap(
    (choice) => languageSchema.safeParse(choice?.trim().slice(0, 2).toLowerCase()).data ?? [],
  );

  return known.at(0) ?? FALLBACK_LANGUAGE;
}
