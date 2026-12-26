import { z } from "zod";
import { createApiRoute } from "@/server/api-route";
import { hearRecording } from "@/server/voice/hear-recording";

const SOUND_TYPES = ["audio/webm", "audio/mp4", "audio/ogg"];
// 30 seconds is well under this in every format a browser records.
const LARGEST_BYTES = 3 * 1024 * 1024;

const recordingSchema = z
  .file()
  .min(1)
  .max(LARGEST_BYTES)
  // Browsers add the codec, as in "audio/webm;codecs=opus", and Sarvam expects the plain type.
  .transform((sound) => new File([sound], "recording", { type: sound.type.split(";")[0] }))
  .refine((sound) => SOUND_TYPES.includes(sound.type));

export const POST = createApiRoute({
  readInput: async (request) => (await request.formData()).get("recording"),
  schema: recordingSchema,
  work: hearRecording,
});
