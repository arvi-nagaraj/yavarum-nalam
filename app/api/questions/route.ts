import { z } from "zod";
import { createApiRoute } from "@/server/api-route";
import { writeReadyQuestions } from "@/server/home/ready-questions";

/** Writes new questions for Home. The app calls it only when the saved ones are out of date. */
export const POST = createApiRoute({
  schema: z.object({}),
  work: writeReadyQuestions,
});
