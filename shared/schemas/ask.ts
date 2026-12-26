import { z } from "zod";

export const LONGEST_QUESTION_LETTERS = 500;

// What the last answer showed, so "that tablet" and "she" can be understood. Only IDs are sent:
// the server looks everything up again.
const previousAnswerSchema = z.object({
  personId: z.uuid(),
  /** The medicines or test results that were on screen. */
  rowIds: z.array(z.uuid()).max(200),
});

export type PreviousAnswer = z.infer<typeof previousAnswerSchema>;

export const askRequestSchema = z.object({
  question: z.string().trim().min(1).max(LONGEST_QUESTION_LETTERS),
  previous: previousAnswerSchema.optional(),
});

const listedMedicineSchema = z.object({
  id: z.string(),
  /** With its strength: "Amlodipine 5 mg". */
  name: z.string(),
  when: z.string(),
  /** The prescription it is from: "Dr. Kumar, 12 December". */
  source: z.string(),
  days: z.string().nullable(),
  /** What it is for and where it is used. */
  details: z.string().nullable(),
  otherDoctors: z.string().nullable(),
  caution: z.string().nullable(),
});

export type ListedMedicine = z.infer<typeof listedMedicineSchema>;

const medicinesAnswerSchema = z.object({
  kind: z.literal("medicines"),
  title: z.string(),
  personId: z.string(),
  medicines: z.array(listedMedicineSchema),
});

const testResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** With its unit, as printed: "7.1 %". */
  value: z.string(),
  source: z.string(),
  before: z.string().nullable(),
});

export type TestResult = z.infer<typeof testResultSchema>;

const resultsAnswerSchema = z.object({
  kind: z.literal("results"),
  title: z.string(),
  personId: z.string(),
  results: z.array(testResultSchema),
});

const messageAnswerSchema = z.object({
  kind: z.literal("message"),
  title: z.string(),
  text: z.string(),
  phoneNumbers: z.array(z.object({ label: z.string(), phoneNumber: z.string() })),
});

export const askAnswerSchema = z.discriminatedUnion("kind", [
  medicinesAnswerSchema,
  resultsAnswerSchema,
  messageAnswerSchema,
]);

export type AskAnswer = z.infer<typeof askAnswerSchema>;

export const readyQuestionsSchema = z.object({ questions: z.array(z.string()) });
