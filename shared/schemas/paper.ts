// The draft of a paper that a person checks, and what they send back to save.
// An empty text means the paper didn't say, or it couldn't be read.

import { z } from "zod";

export const TIMES_OF_DAY = ["morning", "noon", "evening", "night", "as_needed"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

export const FOODS = ["before", "after", "with"] as const;

export const READING_KINDS = [
  "sugar_fasting",
  "sugar_after_food",
  "sugar_random",
  "hba1c",
  "lab",
] as const;
export type ReadingKind = (typeof READING_KINDS)[number];

export const PAPER_TYPES = ["prescription", "lab_report"] as const;
export type PaperType = (typeof PAPER_TYPES)[number];

export const LARGEST_PAPER_BYTES = 4 * 1024 * 1024;

type TextRule = (longest: number) => z.ZodString;

// A draft holds whatever Sarvam read, so its length is checked only when a person saves it.
const anyLength: TextRule = () => z.string();
const limited: TextRule = (longest) => z.string().trim().max(longest);

function createDoctorSchema(text: TextRule) {
  return z.object({
    name: text(120),
    specialty: text(120),
    hospital: text(160),
    address: text(300),
    phone: text(60),
  });
}

function createMedicineSchema(text: TextRule) {
  return z.object({
    name: text(120),
    strength: text(60),
    times: z.array(z.enum(TIMES_OF_DAY)),
    timesWritten: text(120),
    food: z.enum(FOODS).or(z.literal("")),
    /** How many days to take it. Text, because it comes from a box on the screen. */
    days: z.string().regex(/^([1-9]\d{0,2})?$/),
    purpose: text(120),
    usedOn: text(120),
  });
}

function createResultSchema(text: TextRule) {
  return z.object({
    label: text(120),
    value: text(60),
    unit: text(40),
    /** Empty when it is a sugar test, but the paper doesn't say which. */
    kind: z.enum(READING_KINDS).or(z.literal("")),
  });
}

const doctorSchema = createDoctorSchema(limited);
const medicineSchema = createMedicineSchema(limited);
const resultSchema = createResultSchema(limited);

export type DoctorDetails = z.infer<typeof doctorSchema>;
export type MedicineDetails = z.infer<typeof medicineSchema>;
export type ResultDetails = z.infer<typeof resultSchema>;

const mustCheck = { needsCheck: z.boolean() };

export const paperDraftSchema = z.object({
  /** Empty for a bill, or anything else we can't save. */
  type: z.enum(PAPER_TYPES).or(z.literal("")),
  patientName: z.string(),
  /** Who and which saved doctor Sarvam thinks it could be. Null when it couldn't say. */
  possiblePeople: z.array(z.string()).nullable().default(null),
  possibleDoctors: z.array(z.string()).nullable().default(null),
  date: z.string(),
  /** As written on the paper. Only shown, because visits can't be saved yet. */
  nextVisit: z.string().default(""),
  detailsNeedCheck: z.boolean(),
  doctor: createDoctorSchema(anyLength),
  medicines: z.array(createMedicineSchema(anyLength).extend(mustCheck)),
  results: z.array(createResultSchema(anyLength).extend(mustCheck)),
  shouldAskForClearerPhoto: z.boolean(),
});

export type PaperDraft = z.infer<typeof paperDraftSchema>;

const sharedFields = {
  recordId: z.uuid(),
  personId: z.uuid(),
  date: z.iso.date(),
  patientName: z.string().trim().max(120),
  /** True once the person has seen that this paper is already saved. */
  allowRepeat: z.boolean(),
};

export const checkedPaperSchema = z.discriminatedUnion("type", [
  z.object({
    ...sharedFields,
    type: z.literal("prescription"),
    /** One of the family's doctors. Null saves the details below as a new one. */
    doctorId: z.uuid().nullable(),
    doctor: doctorSchema,
    medicines: z
      .array(medicineSchema.extend({ name: medicineSchema.shape.name.min(1) }))
      .min(1)
      .max(40),
  }),
  z.object({
    ...sharedFields,
    type: z.literal("lab_report"),
    labName: z.string().trim().max(160),
    results: z
      .array(
        z.object({
          label: resultSchema.shape.label.min(1),
          value: resultSchema.shape.value.min(1),
          unit: resultSchema.shape.unit,
          kind: z.enum(READING_KINDS),
        }),
      )
      .min(1)
      .max(100),
  }),
]);

export type CheckedPaper = z.infer<typeof checkedPaperSchema>;

export const addedPaperSchema = z.object({ recordId: z.string() });
export const readingStatusSchema = z.object({ isReading: z.boolean() });
