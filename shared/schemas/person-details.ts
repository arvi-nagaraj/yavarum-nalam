import { z } from "zod";

export const SEXES = ["female", "male", "other"] as const;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const EARLIEST_BIRTH_YEAR = 1900;
export const LONGEST_DETAIL_LETTERS = 300;

const noteSchema = z.string().trim().max(LONGEST_DETAIL_LETTERS).nullable();

/** Null means nobody has filled it in. */
export const personDetailsSchema = z.object({
  birth_year: z.number().int().min(EARLIEST_BIRTH_YEAR).nullable(),
  sex: z.enum(SEXES).nullable(),
  blood_group: z.enum(BLOOD_GROUPS).nullable(),
  allergies: noteSchema,
  conditions: noteSchema,
});

export type PersonDetails = z.infer<typeof personDetailsSchema>;
