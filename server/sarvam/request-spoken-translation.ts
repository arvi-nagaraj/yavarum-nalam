// Turns a sentence Sarvam wrote in English into everyday Tamil, Kannada or Hindi. Asked to write in
// those languages directly, it sometimes changed a number or answered in English.

import { z } from "zod";
import { sendToSarvam } from "@/server/sarvam/send-request";
import type { Language } from "@/shared/languages";

const translationSchema = z.object({ translated_text: z.string().min(1) });

export async function requestSpokenTranslation(text: string, language: Language) {
  if (language === "en") {
    return text;
  }

  const request = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: text,
      source_language_code: "en-IN",
      target_language_code: `${language}-IN`,
      model: "mayura:v1",
      // The way people talk. "classic-colloquial" turned a knee into an ankle.
      mode: "modern-colloquial",
    }),
  };
  const reply = await sendToSarvam("/translate", request, {
    service: "translate",
    timeoutMilliseconds: 8_000,
    retryWaitMilliseconds: 500,
  });

  return translationSchema.parse(reply).translated_text;
}
