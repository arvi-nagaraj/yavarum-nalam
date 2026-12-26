import { createApiRoute } from "@/server/api-route";
import { answerQuestion } from "@/server/ask/answer-question";
import { askRequestSchema } from "@/shared/schemas/ask";

export const POST = createApiRoute({
  schema: askRequestSchema,
  work: ({ question }) => answerQuestion(question),
});
