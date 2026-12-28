// The form Sarvam fills in for each question: what kind it is, and who it is about.

import { z } from "zod";
import { parseReply } from "@/server/sarvam/fill-form";
import { RELATIONS } from "@/shared/relations";

export const intentSchema = z.object({
  type: z.enum([
    "ask_medicines",
    "ask_prescriber",
    "ask_readings",
    "ask_appointments",
    "ask_recent_news",
    "ask_emergency",
    "ask_advice",
    "log_reading",
    "add_appointment",
    "call_recap",
    "change_language",
    "unknown",
  ]),
  /** The words for each person, copied first so that Sarvam reads them before it decides. */
  person_words: z.array(z.string()),
  /** "Amma", when that is what the speaker calls someone, whoever she is to them. */
  own_word: z.string().nullable(),
  named_by: z.enum(["relation", "name", "she_or_he", "speaker", "nobody"]),
  /** What they are to the speaker. Our own code looks up who that is. */
  relation: z.enum(RELATIONS).nullable(),
  /** Labels of everyone in the family whose name fits. Any other label is ignored. */
  people: z.array(z.string()),
  sure: z.boolean(),
});

export type Intent = z.infer<typeof intentSchema>;

export function parseIntent(reply: string) {
  return parseReply(intentSchema, reply);
}
