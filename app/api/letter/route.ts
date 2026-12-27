import { z } from "zod";
import { createApiRoute } from "@/server/api-route";
import { writeLetter } from "@/server/letters/sunday-letter";

/** Writes this week's letter. Home calls it only when there is no saved one that still fits. */
export const POST = createApiRoute({ schema: z.object({}), work: writeLetter });
