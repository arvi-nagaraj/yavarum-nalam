// Turns one recording from the browser into text. Every voice feature starts here.
// The sound is passed on to Sarvam and never stored.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { ApiError } from "@/server/api-error";
import { requireFamily } from "@/server/family/get-family";
import { requestTranscript } from "@/server/sarvam/request-transcript";

// Sarvam often misheard these, such as "Patty" for "Paati".
const COMMON_NAMES = ["Amma", "Appa", "Paati", "Thatha", "Akka", "Anna"];

export async function hearRecording(recording: File) {
  const { people } = await requireFamily();
  // Sarvam listens for these. The family's own names matter most, so they come first.
  const names = people.flatMap((person) => [person.name, person.familyName]);
  const hints = [...new Set([...names, ...COMMON_NAMES])];

  const { transcript } = await trackAiRun({ pipeline: "voice", model: "saaras:v4" }, () =>
    requestTranscript(recording, hints),
  );
  const text = transcript.trim();

  // Noise can come back as only a full stop.
  if (!/\p{Letter}|\p{Number}/u.test(text)) {
    throw new ApiError("nothing_heard");
  }

  return { text };
}
