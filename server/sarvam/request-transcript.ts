// Turns up to 30 seconds of speech into text. The sound is only passed on, never stored.

import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import { ApiError } from "@/server/api-error";
import { getSarvamConnection } from "@/server/config";

const SPEECH_PATH = "/speech-to-text";
const TIMEOUT_MILLISECONDS = 15_000;
const RETRY_WAIT_MILLISECONDS = 500;
const RETRY_OUTCOMES = [429, 502, 503, "timeout"];
const MOST_HINTS = 50;

const transcriptSchema = z.object({
  transcript: z.string(),
  language_code: z.string().nullable(),
  language_probability: z.number().nullish(),
});

/** Hints are names Sarvam should listen for: the family first, then medicines. */
export async function requestTranscript(sound: File, hints: string[] = []) {
  let result = await sendRequest(sound, hints);

  if (RETRY_OUTCOMES.includes(result.outcome)) {
    await wait(RETRY_WAIT_MILLISECONDS);
    result = await sendRequest(sound, hints);
  }

  const transcript = transcriptSchema.safeParse(result.body);

  if (!transcript.success) {
    throw new ApiError("ai_unavailable");
  }

  return transcript.data;
}

async function sendRequest(sound: File, hints: string[]) {
  const startedAt = Date.now();
  const result = await postSound(sound, hints);
  console.info(`sarvam speech ${Date.now() - startedAt}ms ${result.outcome}`);

  return result;
}

async function postSound(sound: File, hints: string[]) {
  const { url, apiKey } = getSarvamConnection();
  const form = new FormData();
  form.set("file", sound);
  form.set("model", "saaras:v4");
  // Keeps English words such as "BP" in English letters, as our own checks expect.
  form.set("mode", "codemix");
  form.set("language_code", "unknown");

  if (hints.length > 0) {
    form.set("keyterms", JSON.stringify(hints.slice(0, MOST_HINTS)));
  }

  try {
    const response = await fetch(`${url}${SPEECH_PATH}`, {
      method: "POST",
      headers: { "api-subscription-key": apiKey },
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
    });

    return { outcome: response.status, body: response.ok ? await response.json() : null };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    return { outcome: isTimeout ? "timeout" : "network_error", body: null };
  }
}
