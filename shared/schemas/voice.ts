import { z } from "zod";

// Sarvam takes 30 seconds at most, so stop a little before that.
export const LONGEST_RECORDING_SECONDS = 29;

export const heardSpeechSchema = z.object({ text: z.string() });

// Long enough for a Sunday letter in any language. Sarvam takes 2,500.
export const LONGEST_SPEECH_LETTERS = 2400;

export const speechRequestSchema = z.object({
  text: z.string().trim().min(1).max(LONGEST_SPEECH_LETTERS),
});

/** An MP3, as base64 text. */
export const speechSchema = z.object({ audio: z.string().min(1) });
