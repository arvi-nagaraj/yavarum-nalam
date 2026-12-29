// The words of a reminder. Sarvam writes them from what is saved, and they are shown as they come.
// They are kept until those facts change, so opening Home again is quick and costs nothing.

import { createHash } from "node:crypto";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { ApiError } from "@/server/api-error";
import { getCallPlan, type DueReminder } from "@/server/calls/get-calls";
import { requireFamily } from "@/server/family/get-family";
import { getRequestLanguage } from "@/server/language/request-language";
import { fillForm } from "@/server/sarvam/fill-form";
import {
  parseReminder,
  REMINDER_MODEL,
  requestReminder,
  type ReminderFacts,
} from "@/server/sarvam/request-reminder";
import { requestSpokenTranslation } from "@/server/sarvam/request-spoken-translation";
import type { Language } from "@/shared/languages";

/** Raise it when the instructions change, so every reminder is written again. */
const RULES_VERSION = 4;

/** Null when it must be written, because it is a new day or something was saved since. */
export function findSavedReminder(due: DueReminder, language: Language) {
  const { reminder, madeFrom } = due.saved;
  return madeFrom === hashFacts(collectFacts(due), language) ? reminder : null;
}

export async function writeReminder() {
  const family = await requireFamily();
  const { due } = await getCallPlan(family);

  if (!due) {
    throw new ApiError("invalid_request");
  }

  const language = await getRequestLanguage();
  const facts = collectFacts(due);
  const reminder = await trackAiRun({ pipeline: "home", model: REMINDER_MODEL }, async () => {
    const written = await fillForm(
      (problem) => requestReminder(facts, problem),
      (reply) => parseReminder(reply, facts),
    );
    return written && requestSpokenTranslation(written.reminder, language);
  });

  if (!reminder) {
    throw new ApiError("ai_unavailable");
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("nudges")
    .update({ reminder, reminder_made_from: hashFacts(facts, language) })
    .eq("about_id", due.person.id);

  if (error) {
    console.warn(`database nudges failed: ${error.code}`);
  }

  return { reminder };
}

function collectFacts({ person, daysSince, lastNote }: DueReminder): ReminderFacts {
  return {
    person: person.name,
    relation: person.relation,
    days_since_last_call: daysSince,
    note_after_last_call: lastNote,
  };
}

function hashFacts(facts: ReminderFacts, language: Language) {
  const text = JSON.stringify([RULES_VERSION, language, facts]);
  return createHash("sha256").update(text).digest("hex");
}
