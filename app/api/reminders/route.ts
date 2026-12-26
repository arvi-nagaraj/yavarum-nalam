import { z } from "zod";
import { createApiRoute } from "@/server/api-route";
import { writeReminder } from "@/server/calls/reminder";

/** Writes today's reminder. Home calls it only when there is no saved one that still fits. */
export const POST = createApiRoute({ schema: z.object({}), work: writeReminder });
