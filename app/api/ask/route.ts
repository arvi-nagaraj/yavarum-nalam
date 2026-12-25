import { ApiError } from "@/server/api-error";
import { createApiRoute } from "@/server/api-route";
import { answerQuestion } from "@/server/ask/answer-question";
import { isProduction } from "@/server/config";
import { askRequestSchema } from "@/shared/schemas/ask";

export const POST = createApiRoute({
  // There is no sign-in yet, so a live version would be open to anyone.
  checkAccess: () => {
    if (isProduction()) {
      throw new ApiError("not_available");
    }
  },
  schema: askRequestSchema,
  work: ({ question }) => answerQuestion(question),
});
