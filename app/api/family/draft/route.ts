import { createApiRoute } from "@/server/api-route";
import { readSpokenFamily } from "@/server/family/read-spoken-family";
import { familyDraftRequestSchema } from "@/shared/schemas/family";

export const POST = createApiRoute({
  schema: familyDraftRequestSchema,
  work: ({ text }) => readSpokenFamily(text),
});
