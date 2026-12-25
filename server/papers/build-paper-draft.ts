// Turns Sarvam's reply for one paper into the draft a person checks before anything is saved.

import { countDays } from "@/server/papers/count-days";
import { isHardToRead, medicineNeedsCheck } from "@/server/papers/needs-check";
import { readTimes } from "@/server/papers/read-times";
import { readWrittenDate } from "@/server/papers/read-written-date";
import type { PaperReply } from "@/server/sarvam/paper-fields";

/** This many unclear fields means a new photo is less work than correcting the paper by hand. */
const UNCLEAR_FIELDS_FOR_NEW_PHOTO = 3;

export function buildPaperDraft({ result, annotations }: PaperReply) {
  const isOther = result.paper_type === "other";
  const doctor = isOther ? null : (result.doctor ?? null);
  const date = readWrittenDate(result.date);
  let unclearFields = 0;

  function isUnclear(field: string, value: string | null | undefined) {
    const unclear = Boolean(value) && isHardToRead(readConfidence(annotations, field));
    unclearFields += unclear ? 1 : 0;

    return unclear;
  }

  const isDateUnclear = isUnclear("date", result.date);
  isUnclear("patient_name", result.patient_name);
  isUnclear("next_visit", result.next_visit);
  Object.entries(doctor ?? {}).forEach(([key, value]) => isUnclear(`doctor.${key}`, value));

  const medicines = (isOther ? [] : (result.medicines ?? [])).map((medicine, row) => {
    const field = `medicines.${row}`;
    const { times, needsCheck } = readTimes(medicine.times);
    const isTimeUnclear = isUnclear(`${field}.times`, medicine.times);
    const confidence = {
      name: readConfidence(annotations, `${field}.name`),
      strength: readConfidence(annotations, `${field}.strength`),
    };

    // An empty name or strength was on the paper but couldn't be read, so it counts too.
    unclearFields += !medicine.name || isHardToRead(confidence.name) ? 1 : 0;
    unclearFields += !medicine.strength || isHardToRead(confidence.strength) ? 1 : 0;

    return {
      name: medicine.name ?? null,
      strength: medicine.strength ?? null,
      times,
      timesWritten: medicine.times ?? null,
      timesNeedCheck: needsCheck || isTimeUnclear,
      food: medicine.food ?? null,
      days: countDays(medicine.days),
      purpose: cleanPurpose(medicine.purpose),
      where: medicine.where ?? null,
      needsCheck: medicineNeedsCheck(medicine, confidence),
    };
  });

  const results = result.results ?? [];
  results.forEach((labResult, row) => {
    Object.entries(labResult).forEach(([key, value]) => isUnclear(`results.${row}.${key}`, value));
  });

  return {
    paperType: result.paper_type,
    patientName: result.patient_name ?? null,
    date,
    dateWritten: result.date ?? null,
    dateNeedsCheck: date === null || isDateUnclear,
    doctor,
    medicines,
    results,
    nextVisit: readWrittenDate(result.next_visit),
    shouldAskForClearerPhoto: unclearFields >= UNCLEAR_FIELDS_FOR_NEW_PHOTO,
  };
}

/** The date decides which prescription is the latest, so an unclear one needs a person's answer. */
export function canSavePaper(draft: { dateNeedsCheck: boolean }, dateFromPerson: string | null) {
  return !draft.dateNeedsCheck || dateFromPerson !== null;
}

function cleanPurpose(purpose: string | null | undefined) {
  return purpose?.replace(/^\s*for\s+/i, "").trim() || null;
}

/** Sarvam's confidence has the same shape as its result. A missing one counts as unsure. */
export function readConfidence(annotations: unknown, field: string) {
  const annotation = field.split(".").reduce<unknown>((current, key) => {
    return typeof current === "object" && current !== null ? Reflect.get(current, key) : undefined;
  }, annotations);
  const isFound = typeof annotation === "object" && annotation !== null;

  return isFound ? Number(Reflect.get(annotation, "confidence") ?? 0) : 0;
}
