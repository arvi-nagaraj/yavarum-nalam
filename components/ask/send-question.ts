import { askAnswerSchema, type AskAnswer, type PreviousAnswer } from "@/shared/schemas/ask";
import { sendToApi } from "@/shared/send-to-api";

type AskResult = { answer: AskAnswer } | { code: string; requestId: string | null };

/** Never throws. A failure gives a code, and the request ID when the server was reached. */
export async function sendQuestion(
  question: string,
  previous: PreviousAnswer | undefined,
): Promise<AskResult> {
  const result = await sendToApi("/api/ask", { question, previous }, askAnswerSchema);

  return "data" in result ? { answer: result.data } : result;
}
