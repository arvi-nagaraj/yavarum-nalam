// Turns a question into a small checked form. A reply that fails twice becomes "unknown".

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { fillForm } from "@/server/sarvam/fill-form";
import { parseIntent, type Intent } from "@/server/sarvam/intent-form";
import { INTENT_MODEL, requestIntent } from "@/server/sarvam/request-intent";
import { getToday } from "@/shared/format-date";
import type { Person } from "@/server/db/types";

export async function readIntent(text: string, speaker: Person, people: Person[]): Promise<Intent> {
  const question = { text, speaker, people, today: getToday() };
  const intent = await trackAiRun({ pipeline: "ask", model: INTENT_MODEL }, () =>
    fillForm(
      (problem) => requestIntent(question, problem),
      (reply) => parseIntent(reply),
    ),
  );

  return intent ?? { type: "unknown", person: null, topic: null, period: null, sure: false };
}
