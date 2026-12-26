// Turns a sentence into speech with Sarvam's Bulbul. The sound is played once and never stored.

import { z } from "zod";
import { sendToSarvam } from "@/server/sarvam/send-request";
import type { Language } from "@/shared/languages";

export const SPEECH_MODEL = "bulbul:v4-flash";

/** Chosen by ear. The Tamil voice was made for Tamil. */
const VOICES: Record<Language, string> = {
  en: "ishita_en_medical",
  ta: "thenmozhi_ta_customer",
  kn: "ishita_en_medical",
  hi: "ishita_en_medical",
};

const speechReplySchema = z.object({ audios: z.array(z.string()).min(1) });

/** Gives an MP3 as base64 text. */
export async function requestSpeech(text: string, language: Language) {
  const request = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: SPEECH_MODEL,
      text,
      language_code: `${language}-IN`,
      speaker: VOICES[language],
      speech_sample_rate: 24_000,
      // Reads dates and "5 mg" as words.
      enable_preprocessing: true,
      output_audio_codec: "mp3",
    }),
  };
  const reply = await sendToSarvam("/text-to-speech", request, {
    service: "speech",
    timeoutMilliseconds: 15_000,
    retryWaitMilliseconds: 500,
  });

  return speechReplySchema.parse(reply).audios[0];
}
