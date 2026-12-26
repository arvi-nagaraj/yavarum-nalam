"use server";

import { saveLanguage } from "@/server/language/save-language";
import { languageSchema } from "@/shared/languages";

export async function changeLanguage(language: string) {
  const chosen = languageSchema.safeParse(language);

  if (chosen.success) {
    await saveLanguage(chosen.data);
  }
}
