import { z } from "zod";

export const askRequestSchema = z.object({ question: z.string().trim().min(1).max(500) });

const medicinesAnswerSchema = z.object({
  kind: z.literal("medicines"),
  title: z.string(),
  medicines: z.array(
    z.object({ name: z.string(), when: z.string(), caution: z.string().nullable() }),
  ),
  sources: z.array(z.string()),
});

const messageAnswerSchema = z.object({
  kind: z.literal("message"),
  title: z.string(),
  text: z.string(),
  phoneNumbers: z.array(z.object({ label: z.string(), phoneNumber: z.string() })),
});

export const askAnswerSchema = z.discriminatedUnion("kind", [
  medicinesAnswerSchema,
  messageAnswerSchema,
]);

export type AskAnswer = z.infer<typeof askAnswerSchema>;
