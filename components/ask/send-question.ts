import { z } from "zod";
import { askAnswerSchema, type AskAnswer } from "@/shared/schemas/ask";

const replySchema = z.union([
  z.object({ data: askAnswerSchema }),
  z.object({ error: z.object({ code: z.string(), requestId: z.string() }) }),
]);

type AskResult = { answer: AskAnswer } | { requestId: string | null };

/** Never throws. A failure gives the request ID, or null when the server was not reached. */
export async function sendQuestion(question: string): Promise<AskResult> {
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const reply = replySchema.parse(await response.json());

    return "data" in reply ? { answer: reply.data } : { requestId: reply.error.requestId };
  } catch {
    return { requestId: null };
  }
}
