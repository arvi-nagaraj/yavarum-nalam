// The form Sarvam fills in for each question. It holds what was asked, never an answer.

import { z } from "zod";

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

/** Reads one reply. Sarvam sometimes writes the word "null" instead of leaving a field empty. */
export function parseIntent(reply: string) {
  try {
    const intent = intentSchema.safeParse(JSON.parse(reply));

    if (intent.success) {
      const { person, topic, period } = intent.data;
      Object.assign(intent.data, {
        person: emptyNullWord(person),
        topic: emptyNullWord(topic),
        period: emptyNullWord(period),
      });
    }

    return intent;
  } catch {
    return intentSchema.safeParse(null);
  }
}

function emptyNullWord(value: string | null) {
  return value?.trim().toLowerCase() === "null" ? null : value;
}
