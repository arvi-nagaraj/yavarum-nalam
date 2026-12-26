// Turns a sentence into speech with Sarvam's Bulbul. The sound is played once and never stored.

import { z } from "zod";
import { sendToSarvam } from "@/server/sarvam/send-request";
import type { Language } from "@/shared/languages";

export const SPEECH_MODEL = "bulbul:v3";
/** One voice that speaks all four languages, so the app always sounds like the same person. */
const VOICE = "ishita";
/** A little slower than usual, for older listeners. */
const PACE = 0.9;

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
      speaker: VOICE,
      pace: PACE,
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
