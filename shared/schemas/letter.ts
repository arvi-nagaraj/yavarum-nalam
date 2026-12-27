import { z } from "zod";

export const letterResultSchema = z.object({ isWritten: z.boolean() });
