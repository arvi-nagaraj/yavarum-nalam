import { createApiRoute } from "@/server/api-route";
import { readAloud } from "@/server/voice/read-aloud";
import { speechRequestSchema } from "@/shared/schemas/voice";

export const POST = createApiRoute({
  schema: speechRequestSchema,
  work: ({ text }) => readAloud(text),
});
