import { z } from "zod";

// Sarvam takes 30 seconds at most, so stop a little before that.
export const LONGEST_RECORDING_SECONDS = 29;

export const heardSpeechSchema = z.object({ text: z.string() });
