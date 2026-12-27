import { createApiRoute } from "@/server/api-route";
import { answerQuestion } from "@/server/ask/answer-question";
import { requireFamily } from "@/server/family/get-family";
import { rememberChoice } from "@/server/home/start-choices";
import { askRequestSchema } from "@/shared/schemas/ask";

export const POST = createApiRoute({
  schema: askRequestSchema,
  work: async ({ question, previous }) => {
    const answer = await answerQuestion(question, previous);
    // Home's list of first steps then ticks "Ask Nalam AI".
    await rememberChoice("asked", (await requireFamily()).me.id);

    return answer;
  },
});
