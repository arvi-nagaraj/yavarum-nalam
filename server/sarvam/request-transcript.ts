// Turns up to 30 seconds of speech into text. The sound is only passed on, never stored.

import { z } from "zod";
import { ApiError } from "@/server/api-error";
import { sendToSarvam } from "@/server/sarvam/send-request";

const MOST_HINTS = 50;

const transcriptSchema = z.object({
  transcript: z.string(),
  language_code: z.string().nullable(),
  language_probability: z.number().nullish(),
});

/** Hints are names Sarvam should listen for: the family first, then medicines. */
export async function requestTranscript(sound: File, hints: string[] = []) {
  const form = new FormData();
  form.set("file", sound);
  form.set("model", "saaras:v4");
  // Keeps English words such as "BP" in English letters, as our own checks expect.
  form.set("mode", "codemix");
  form.set("language_code", "unknown");

  if (hints.length > 0) {
    form.set("keyterms", JSON.stringify(hints.slice(0, MOST_HINTS)));
  }

  const reply = await sendToSarvam(
    "/speech-to-text",
    { method: "POST", body: form },
    { service: "speech", timeoutMilliseconds: 15_000, retryWaitMilliseconds: 500 },
  );
  const transcript = transcriptSchema.safeParse(reply);

  if (!transcript.success) {
    console.warn("sarvam speech unusable reply");
    throw new ApiError("ai_unavailable");
  }

  return transcript.data;
}
