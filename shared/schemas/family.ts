import { z } from "zod";
import { RELATIONS } from "@/shared/relations";

export const LONGEST_NAME_LETTERS = 60;
export const LONGEST_FULL_NAME_LETTERS = 120;
export const LONGEST_SPOKEN_LETTERS = 2_000;
export const MOST_NEW_PEOPLE = 20;

export const familyDraftRequestSchema = z.object({
  text: z.string().trim().min(1).max(LONGEST_SPOKEN_LETTERS),
});

/** An empty name or relation is for the person to fill in. */
export const familyDraftSchema = z.object({
  people: z.array(
    z.object({
      name: z.string(),
      fullName: z.string(),
      relation: z.enum(RELATIONS).nullable(),
    }),
  ),
});

export type FamilyDraft = z.infer<typeof familyDraftSchema>;

/** Null is "someone else", which is not the same as an unanswered question. */
export const newPeopleSchema = z.object({
  hasAgreed: z.literal(true),
  people: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(LONGEST_NAME_LETTERS),
        relation: z.enum(RELATIONS).nullable(),
        fullName: z.string().trim().max(LONGEST_FULL_NAME_LETTERS),
        phone: z.string().max(30),
      }),
    )
    .min(1)
    .max(MOST_NEW_PEOPLE),
});

export type NewPeople = z.infer<typeof newPeopleSchema>;
