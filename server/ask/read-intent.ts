// Turns a question into a small checked form. A reply that fails twice becomes "unknown".

import { z } from "zod";
import { intentSchema, type Intent } from "@/server/sarvam/intent-form";
import { requestIntent } from "@/server/sarvam/request-intent";
import type { Person } from "@/server/db/sample-records";

const INDIAN_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

export async function readIntent(text: string, speaker: Person, people: Person[]): Promise<Intent> {
  const question = { text, speaker, people, today: INDIAN_DATE.format(new Date()) };
  const firstReply = parseIntent(await requestIntent(question));

  if (firstReply.success) {
    return firstReply.data;
  }

  const problem = z.prettifyError(firstReply.error);
  const secondReply = parseIntent(await requestIntent(question, problem));

  if (secondReply.success) {
    return secondReply.data;
  }

  console.warn("intent reply was not valid twice, treated as unknown");
  return { type: "unknown", person: null, topic: null, period: null, sure: false };
}

function parseIntent(reply: string) {
  try {
    return intentSchema.safeParse(JSON.parse(reply));
  } catch {
    return intentSchema.safeParse(null);
  }
}
