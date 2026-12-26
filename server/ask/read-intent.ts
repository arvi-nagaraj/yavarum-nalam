// Turns a question into a small checked form. A reply that fails twice becomes "unknown".

import { fillForm } from "@/server/sarvam/fill-form";
import { parseIntent, type Intent } from "@/server/sarvam/intent-form";
import { requestIntent } from "@/server/sarvam/request-intent";
import type { Person } from "@/server/db/types";

const INDIAN_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

export async function readIntent(text: string, speaker: Person, people: Person[]): Promise<Intent> {
  const question = { text, speaker, people, today: INDIAN_DATE.format(new Date()) };
  const intent = await fillForm(
    (problem) => requestIntent(question, problem),
    (reply) => parseIntent(reply),
  );

  return intent ?? { type: "unknown", person: null, topic: null, period: null, sure: false };
}
