// The field list sent with every paper, and the shape we expect back.

import { z } from "zod";

function describeText(description: string) {
  return { type: "string", description };
}

export const PAPER_INSTRUCTIONS = [
  "Copy every value exactly as it is written. Never correct a spelling.",
  "Return null for a blank, faint, stained or hidden value. Never guess a value.",
].join(" ");

// Dates and times are copied as written, because reformatting lowers Sarvam's confidence.
export const PAPER_FIELDS = {
  type: "object",
  properties: {
    paper_type: {
      type: "string",
      enum: ["prescription", "lab_report", "other"],
      description:
        "prescription = a doctor's list of medicines to take. lab_report = measured test results. " +
        "other = anything else, including a bill or receipt from a pharmacy.",
    },
    patient_name: describeText("Name of the patient, with any title. Never the doctor."),
    date: describeText("Date of the paper, as written. Never the date of the next visit."),
    doctor: {
      type: "object",
      description: "The doctor who wrote or asked for this paper",
      properties: {
        name: describeText("Name of the doctor, with any title"),
        specialty: describeText("The doctor's field of medicine. Null if not written."),
        hospital: describeText("Name of the clinic or hospital"),
        address: describeText("Address of the clinic or hospital"),
        phone: describeText("Phone number of the clinic or hospital, digits and spaces only"),
      },
    },
    medicines: {
      type: "array",
      description: "One row per prescribed medicine. Empty for a lab report, bill or receipt.",
      items: {
        type: "object",
        properties: {
          name: describeText("Medicine name only, without its form, number or strength"),
          strength: describeText("Strength with its unit, as written. Null if hard to read."),
          times: describeText("When or how often to take it, as written. Never the food or days."),
          food: describeText("Before or after food, as written. Null if not written."),
          days: describeText("How long to take it, as written. Null if not written."),
          purpose: describeText("What it is for, only if written. Never worked out."),
          where: describeText("Part of the body it is put on, as written. Null if not written."),
        },
      },
    },
    results: {
      type: "array",
      description: "One row per measured test result. Empty for a prescription or bill.",
      items: {
        type: "object",
        properties: {
          test: describeText("Name of the test, as written"),
          value: describeText("Measured value only. Never the normal range."),
          unit: describeText("Unit of the measured value, as written"),
        },
      },
    },
    next_visit: describeText("When to come back, as written. Null if not written."),
  },
};

const textSchema = z.string().nullish();

export const paperReplySchema = z.object({
  result: z.object({
    paper_type: z.enum(["prescription", "lab_report", "other"]).nullable(),
    patient_name: textSchema,
    date: textSchema,
    doctor: z
      .object({
        name: textSchema,
        specialty: textSchema,
        hospital: textSchema,
        address: textSchema,
        phone: textSchema,
      })
      .nullish(),
    medicines: z
      .array(
        z.object({
          name: textSchema,
          strength: textSchema,
          times: textSchema,
          food: textSchema,
          days: textSchema,
          purpose: textSchema,
          where: textSchema,
        }),
      )
      .nullish(),
    results: z.array(z.object({ test: textSchema, value: textSchema, unit: textSchema })).nullish(),
    next_visit: textSchema,
  }),
  annotations: z.unknown(),
});

export type PaperReply = z.infer<typeof paperReplySchema>;
