import { z } from "zod";
import { createApiRoute } from "@/server/api-route";
import { addPaper } from "@/server/papers/add-paper";
import { LARGEST_PAPER_BYTES } from "@/shared/schemas/paper";

export const POST = createApiRoute({
  readInput: async (request) => Object.fromEntries(await request.formData()),
  schema: z.object({ file: z.file().min(1).max(LARGEST_PAPER_BYTES), personId: z.uuid() }),
  work: addPaper,
});
