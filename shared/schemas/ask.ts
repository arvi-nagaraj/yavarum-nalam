import { z } from "zod";
import { languageSchema } from "@/shared/languages";

export const LONGEST_QUESTION_LETTERS = 500;

// The last question and what its answer showed, so "that tablet" and "she" can be understood. Only IDs are sent:
// the server looks everything up again.
const previousAnswerSchema = z.object({
  /** Missing when the answer was about several people. */
  personId: z.uuid().nullable(),
  question: z.string().max(LONGEST_QUESTION_LETTERS),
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

const testResultSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** With its unit, as printed: "7.1 %". */
  value: z.string(),
  source: z.string(),
  before: z.string().nullable(),
});

export type TestResult = z.infer<typeof testResultSchema>;

const callNoteSchema = z.object({
  id: z.string(),
  /** In the caller's own words. */
  text: z.string(),
  /** "Arjun, 26 December". */
  source: z.string(),
});

export type CallNote = z.infer<typeof callNoteSchema>;

const personRowsSchema = z.object({
  id: z.string(),
  name: z.string(),
  notes: z.array(callNoteSchema),
  medicines: z.array(listedMedicineSchema),
  results: z.array(testResultSchema),
});

/** The saved facts an answer comes from, for one person. */
export type PersonRows = z.infer<typeof personRowsSchema>;

const aboutPerson = { personId: z.string(), name: z.string() };
const answerButtonSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("call"), name: z.string(), phone: z.string() }),
  z.object({ kind: z.literal("note_a_call"), ...aboutPerson }),
  z.object({ kind: z.literal("add_document"), ...aboutPerson }),
  z.object({ kind: z.literal("set_reminder") }),
  z.object({ kind: z.literal("change_language") }),
  z.object({ kind: z.literal("emergency_numbers") }),
]);

export type AnswerButton = z.infer<typeof answerButtonSchema>;

const writtenAnswerSchema = z.object({
  kind: z.literal("answer"),
  /** Written by Sarvam. The saved facts it comes from are listed below it. */
  sentence: z.string(),
  /** True when it explains a word, which nobody in the family saved. */
  isGeneral: z.boolean(),
  language: languageSchema,
  nextQuestions: z.array(z.string()),
  personId: z.string().nullable(),
  people: z.array(personRowsSchema),
  buttons: z.array(answerButtonSchema),
});

const messageAnswerSchema = z.object({
  kind: z.literal("message"),
  title: z.string(),
  text: z.string(),
  phoneNumbers: z.array(z.object({ label: z.string(), phoneNumber: z.string() })),
});

export const askAnswerSchema = z.discriminatedUnion("kind", [
  writtenAnswerSchema,
  messageAnswerSchema,
]);

export type AskAnswer = z.infer<typeof askAnswerSchema>;

export const readyQuestionsSchema = z.object({ questions: z.array(z.string()) });
