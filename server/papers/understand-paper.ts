// Lets Sarvam work out what a paper's words mean, and who it could belong to.
// Our code reads "1-0-1" itself, and refuses an answer about something the paper doesn't say.

import { ApiError } from "@/server/api-error";
import { readDoseNumbers } from "@/server/papers/read-dose-numbers";
import { fillForm, parseReply } from "@/server/sarvam/fill-form";
import {
  paperMeaningSchema,
  requestPaperMeaning,
  type WrittenPaper,
} from "@/server/sarvam/request-paper-meaning";
import type { SavedDoctor } from "@/server/papers/get-papers";
import type { PaperReply } from "@/server/sarvam/paper-fields";
import type { PaperDraft, ReadingKind, TimeOfDay } from "@/shared/schemas/paper";

type FamilyNames = { people: { id: string; fullName: string | null }[]; doctors: SavedDoctor[] };

export type PaperMeaning = {
  medicines: { times: TimeOfDay[]; food: PaperDraft["medicines"][number]["food"]; days: string }[];
  testKinds: (ReadingKind | "")[];
  /** Null when Sarvam couldn't say, so nobody is suggested. */
  possiblePeople: string[] | null;
  possibleDoctors: string[] | null;
};

export async function understandPaper(
  { result }: PaperReply,
  family: FamilyNames,
): Promise<PaperMeaning> {
  const people = family.people.flatMap(({ id, fullName }) => (fullName ? [{ id, fullName }] : []));
  const written: WrittenPaper = {
    medicines: (result.medicines ?? []).map((medicine, row) => ({
      row,
      times: medicine.times ?? null,
      food: medicine.food ?? null,
      days: medicine.days ?? null,
    })),
    tests: (result.results ?? []).map(({ test }, row) => ({ row, name: test ?? null })),
    patient: result.patient_name ?? null,
    people: people.map(({ fullName }, index) => ({ label: `P${index + 1}`, name: fullName })),
    doctor: { name: result.doctor?.name ?? null, clinic: result.doctor?.hospital ?? null },
    doctors: family.doctors.map(({ name, hospital }, index) => ({
      label: `D${index + 1}`,
      name,
      clinic: hospital,
    })),
  };
  const meaning = await askSarvam(written);

  return {
    medicines: written.medicines.map(({ row, times, food, days }) => {
      const found = meaning?.medicines.find((medicine) => medicine.row === row);

      return {
        times: (times && (readDoseNumbers(times) ?? found?.times)) || [],
        food: (food && found?.food) || "",
        days: days && found?.days && isPossibleLength(found.days) ? String(found.days) : "",
      };
    }),
    testKinds: written.tests.map(
      ({ row, name }) => (name && meaning?.tests.find((test) => test.row === row)?.kind) || "",
    ),
    possiblePeople: meaning && findLabelled("P", people, written.patient, meaning.people),
    possibleDoctors:
      meaning && findLabelled("D", family.doctors, written.doctor.name, meaning.doctors),
  };
}

/** Null when Sarvam is down or unusable. The paper can still be checked and filled in by hand. */
async function askSarvam(written: WrittenPaper) {
  try {
    return await fillForm(
      (problem) => requestPaperMeaning(written, problem),
      (reply) => parseReply(paperMeaningSchema, reply),
    );
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }

    return null;
  }
}

/** More than 999 days is a misreading. */
function isPossibleLength(days: number) {
  return Number.isInteger(days) && days > 0 && days < 1000;
}

function findLabelled(
  letter: string,
  rows: { id: string }[],
  nameOnPaper: string | null,
  answers: { label: string; isSameName: boolean }[],
) {
  const labels = answers.flatMap(({ label, isSameName }) => (isSameName ? [label] : []));

  // Without a name on the paper, a match could only be a guess.
  return nameOnPaper?.trim()
    ? rows.filter((_row, index) => labels.includes(`${letter}${index + 1}`)).map(({ id }) => id)
    : [];
}
