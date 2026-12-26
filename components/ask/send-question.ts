import { askAnswerSchema, type AskAnswer } from "@/shared/schemas/ask";
import { sendToApi } from "@/shared/send-to-api";

type AskResult = { answer: AskAnswer } | { requestId: string | null };

/** Never throws. A failure gives the request ID, or null when the server was not reached. */
export async function sendQuestion(question: string): Promise<AskResult> {
  const result = await sendToApi("/api/ask", { question }, askAnswerSchema);

  return "data" in result ? { answer: result.data } : { requestId: result.requestId };
}
