import { language } from "next/root-params";
import { loadPhrases } from "@/server/language/load-phrases";
import { FALLBACK_LANGUAGE, languageSchema } from "@/shared/languages";

/** The words for the page being opened. API routes and actions use getRequestPhrases instead. */
export async function getPhrases() {
  return loadPhrases(languageSchema.catch(FALLBACK_LANGUAGE).parse(await language()));
}
