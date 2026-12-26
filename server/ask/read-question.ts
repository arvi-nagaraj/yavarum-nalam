// Sarvam reads one question twice at the same moment: what is asked and about whom, and which
// saved items it means. Two short forms gave better answers than one long form.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { fillForm } from "@/server/sarvam/fill-form";
import { parseIntent } from "@/server/sarvam/intent-form";
import { INTENT_MODEL, requestIntent, type IntentQuestion } from "@/server/sarvam/request-intent";
import { parseItems, requestItems, type ItemsQuestion } from "@/server/sarvam/request-items";
import { getToday } from "@/shared/format-date";

/** Either part is null when Sarvam's reply can't be used. It fails when Sarvam can't be reached. */
export async function readQuestion(details: IntentQuestion & Omit<ItemsQuestion, "today">) {
  const question = { ...details, today: getToday() };

  // One question counts once in the daily limits.
  return trackAiRun({ pipeline: "ask", model: INTENT_MODEL }, async () => {
    const [intent, items] = await Promise.all([
      fillForm((problem) => requestIntent(question, problem), parseIntent),
      // An emergency needs only the first part, so a problem here must not hide the numbers.
      fillForm((problem) => requestItems(question, problem), parseItems).catch(() => null),
    ]);

    return { intent, items };
  });
}
