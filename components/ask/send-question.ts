import { z } from "zod";
import { askAnswerSchema, type AskAnswer } from "@/shared/schemas/ask";

const replySchema = z.union([
  z.object({ data: askAnswerSchema }),
  z.object({ error: z.object({ code: z.string(), requestId: z.string() }) }),
]);

// Longer than the server can take with its own retries, so this only ends a lost connection.
const TIMEOUT_MILLISECONDS = 40_000;

type AskResult = { answer: AskAnswer } | { requestId: string | null };

/** Never throws. A failure gives the request ID, or null when the server was not reached. */
export async function sendQuestion(question: string): Promise<AskResult> {
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
      signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
    });
    const reply = replySchema.parse(await response.json());

    return "data" in reply ? { answer: reply.data } : { requestId: reply.error.requestId };
  } catch {
    return { requestId: null };
  }
}
