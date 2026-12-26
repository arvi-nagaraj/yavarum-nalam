// Turns a question into a small checked form. A reply that fails twice becomes "unknown".

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { fillForm } from "@/server/sarvam/fill-form";
import { parseIntent, type Intent } from "@/server/sarvam/intent-form";
import { INTENT_MODEL, requestIntent, type Question } from "@/server/sarvam/request-intent";
import { getToday } from "@/shared/format-date";

export const UNKNOWN_INTENT: Intent = {
  type: "unknown",
  person: null,
  topic: null,
  points_back: false,
  scope: "all",
  items: [],
  time_of_day: null,
  period: null,
  from_date: null,
  to_date: null,
  sure: false,
};

export async function readIntent(details: Omit<Question, "today">): Promise<Intent> {
  const question = { ...details, today: getToday() };
  const intent = await trackAiRun({ pipeline: "ask", model: INTENT_MODEL }, () =>
    fillForm(
      (problem) => requestIntent(question, problem),
      (reply) => parseIntent(reply),
    ),
  );

  return intent ?? UNKNOWN_INTENT;
}
