import { ApiError } from "@/server/api-error";
import { createApiRoute } from "@/server/api-route";
import { answerQuestion } from "@/server/ask/answer-question";
import { isProduction } from "@/server/config";
import { askRequestSchema } from "@/shared/schemas/ask";

export const POST = createApiRoute({
  // Until families are built, nothing here checks who is asking, so the live app must refuse.
  checkAccess: () => {
    if (isProduction()) {
      throw new ApiError("not_available");
    }
  },
  schema: askRequestSchema,
  work: ({ question }) => answerQuestion(question),
});
