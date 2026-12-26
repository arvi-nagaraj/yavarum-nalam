import type { Language } from "@/shared/languages";

/** "Paati, Appa and Arjun", in the way each language says it. */
export function joinNames(names: string[], language: Language) {
  return new Intl.ListFormat(language).format(names);
}
