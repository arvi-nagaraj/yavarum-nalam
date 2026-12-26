// Reads an answer aloud in the person's chosen language. The sound is not stored.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { getRequestLanguage } from "@/server/language/request-language";
import { requestSpeech, SPEECH_MODEL } from "@/server/sarvam/request-speech";

export async function readAloud(text: string) {
  const language = await getRequestLanguage();
  const audio = await trackAiRun({ pipeline: "speech", model: SPEECH_MODEL }, () =>
    requestSpeech(text, language),
  );

  return { audio };
}
