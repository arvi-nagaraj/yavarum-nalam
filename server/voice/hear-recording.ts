// Turns one recording from the browser into text. Every voice feature starts here.
// The sound is passed on to Sarvam and never stored.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { ApiError } from "@/server/api-error";
import { requireFamily } from "@/server/family/get-family";
import { requestTranscript } from "@/server/sarvam/request-transcript";
import { FAMILY_WORDS } from "@/shared/family-words";

export async function hearRecording(recording: File) {
  const { people } = await requireFamily();
  // Sarvam listens for these. The family's own names matter most, so they come first.
  const names = people.map((person) => person.name);
  const familyWords = FAMILY_WORDS.map(({ english }) => english[0]);
  const hints = [...new Set([...names, ...familyWords])];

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
