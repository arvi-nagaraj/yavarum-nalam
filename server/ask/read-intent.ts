// Turns a question into a small checked form. A reply that fails twice becomes "unknown".

import { z } from "zod";
import { requestIntent } from "@/server/sarvam/request-intent";

const intentSchema = z.object({
  type: z.enum(["ask_medicines", "ask_advice", "ask_emergency", "unknown"]),
  person: z.string().nullable(),
  topic: z.string().nullable(),
});

type Intent = z.infer<typeof intentSchema>;

export async function readIntent(question: string, knownNames: string[]): Promise<Intent> {
  const firstReply = parseIntent(await requestIntent(question, knownNames));

  if (firstReply.success) {
    return firstReply.data;
  }

  const problem = z.prettifyError(firstReply.error);
  const secondReply = parseIntent(await requestIntent(question, knownNames, problem));

  if (secondReply.success) {
    return secondReply.data;
  }

  console.warn("intent reply was not valid twice, treated as unknown");
  return { type: "unknown", person: null, topic: null };
}

function parseIntent(reply: string) {
  try {
    return intentSchema.safeParse(JSON.parse(reply));
  } catch {
    return intentSchema.safeParse(null);
  }
}
