import { z } from "zod";

export const LONGEST_NOTE_LETTERS = 1000;

/** How often someone can be reminded to call, in days. */
export const CALL_GAPS = [2, 3, 5, 7, 14] as const;

export const reminderSchema = z.object({ reminder: z.string() });
