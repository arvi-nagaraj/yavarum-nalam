import { z } from "zod";
import { createApiRoute } from "@/server/api-route";
import { checkReading } from "@/server/papers/check-reading";

export const POST = createApiRoute({
  readInput: async (_request, parameters) => ({ recordId: parameters.id }),
  schema: z.object({ recordId: z.uuid() }),
  work: checkReading,
});
