import { z } from "zod";
import { languageSchema } from "@/shared/languages";

export const LONGEST_QUESTION_LETTERS = 500;

// What the last answer showed, so "that tablet" and "she" can be understood. Only IDs are sent:
// the server looks everything up again.
const previousAnswerSchema = z.object({
  personId: z.uuid(),
  /** The medicines, test results or notes that were on screen. */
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

const listAnswerSchema = z.object({
  /** The answer itself. The saved facts it comes from are listed below it. */
  sentence: z.string(),
  language: languageSchema,
  /** Written by Sarvam, and answerable from what is saved. */
  nextQuestions: z.array(z.string()),
  personId: z.string(),
});

const medicinesAnswerSchema = listAnswerSchema.extend({
  kind: z.literal("medicines"),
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

const resultsAnswerSchema = listAnswerSchema.extend({
  kind: z.literal("results"),
  results: z.array(testResultSchema),
});

const callNoteSchema = z.object({
  id: z.string(),
  /** In the caller's own words. */
  text: z.string(),
  /** "Arjun, 26 December". */
  source: z.string(),
});

export type CallNote = z.infer<typeof callNoteSchema>;

const notesAnswerSchema = listAnswerSchema.extend({
  kind: z.literal("notes"),
  notes: z.array(callNoteSchema),
});

const messageAnswerSchema = z.object({
  kind: z.literal("message"),
  title: z.string(),
  text: z.string(),
  phoneNumbers: z.array(z.object({ label: z.string(), phoneNumber: z.string() })),
  /** Not a question about the records, such as "Hello", so Ask suggests some that are. */
  isOffTopic: z.boolean().optional(),
});

export const askAnswerSchema = z.discriminatedUnion("kind", [
  medicinesAnswerSchema,
  resultsAnswerSchema,
  notesAnswerSchema,
  messageAnswerSchema,
]);

export type AskAnswer = z.infer<typeof askAnswerSchema>;
export type ListAnswer = Exclude<AskAnswer, { kind: "message" }>;

export const readyQuestionsSchema = z.object({ questions: z.array(z.string()) });
