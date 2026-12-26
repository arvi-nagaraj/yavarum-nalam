// The form Sarvam fills in for each question. It holds what was asked, never an answer.

import { z } from "zod";
import { emptyNullWord, parseReply } from "@/server/sarvam/fill-form";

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
  person: z.string().nullable(),
  topic: z.string().nullable(),
  period: z.string().nullable(),
  sure: z.boolean(),
});

export type Intent = z.infer<typeof intentSchema>;

/** Reads one reply. */
export function parseIntent(reply: string) {
  const intent = parseReply(intentSchema, reply);

  if (intent.success) {
    const { person, topic, period } = intent.data;
    Object.assign(intent.data, {
      person: emptyNullWord(person),
      topic: emptyNullWord(topic),
      period: emptyNullWord(period),
    });
  }

  return intent;
}
