// The language of the person who sent this request, for API routes and actions.

import { cookies, headers } from "next/headers";
import { chooseLanguage, LANGUAGE_COOKIE } from "@/server/language/choose-language";
import { loadPhrases } from "@/server/language/load-phrases";
import { languageSchema } from "@/shared/languages";

/** Null until someone has chosen one. */
export async function getSavedLanguage() {
  return languageSchema.safeParse((await cookies()).get(LANGUAGE_COOKIE)?.value).data ?? null;
}

export async function getRequestLanguage() {
  return chooseLanguage(
    (await getSavedLanguage()) ?? undefined,
    (await headers()).get("accept-language"),
  );
}

export async function getRequestPhrases() {
  return loadPhrases(await getRequestLanguage());
}
