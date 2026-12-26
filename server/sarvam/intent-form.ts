// The form Sarvam fills in for each question. It holds what was asked, never an answer.

import { z } from "zod";
import { emptyNullWord, parseReply } from "@/server/sarvam/fill-form";
import { TIMES_OF_DAY } from "@/shared/schemas/paper";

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
  /** "That tablet?" or "And in May?" Our code then uses what the last answer showed. */
  points_back: z.boolean(),
  // Sarvam fills these in from top to bottom, so it looks through the list before judging it.
  /** Labels copied from the list we sent. Any other label is ignored. */
  items: z.array(z.string()),
  /** "missing" means a medicine or test was asked for, and it isn't in the family's list. */
  scope: z.enum(["all", "some", "missing"]),
  time_of_day: z.enum(TIMES_OF_DAY).nullable(),
  period: z.string().nullable(),
  from_date: z.string().nullable(),
  to_date: z.string().nullable(),
  sure: z.boolean(),
});

export type Intent = z.infer<typeof intentSchema>;

/** Reads one reply. */
export function parseIntent(reply: string) {
  const intent = parseReply(intentSchema, reply);

  if (intent.success) {
    const { person, topic, period, from_date: fromDate, to_date: toDate } = intent.data;
    Object.assign(intent.data, {
      person: emptyNullWord(person),
      topic: emptyNullWord(topic),
      period: emptyNullWord(period),
      from_date: keepRealDate(fromDate),
      to_date: keepRealDate(toDate),
    });
  }

  return intent;
}

/** A date that can't be read is left out, so it never hides a result. */
function keepRealDate(date: string | null) {
  return z.iso.date().safeParse(date).data ?? null;
}
