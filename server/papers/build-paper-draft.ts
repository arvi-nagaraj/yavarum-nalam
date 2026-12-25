// Turns Sarvam's reply for one paper into the draft a person checks before anything is saved.

import { countDays } from "@/server/papers/count-days";
import { findUnclearFields } from "@/server/papers/find-unclear-fields";
import { readTimes } from "@/server/papers/read-times";
import { readWrittenDate } from "@/server/papers/read-written-date";
import type { PaperReply } from "@/server/sarvam/paper-fields";

/** This many unclear fields means a new photo is less work than correcting the paper by hand. */
const UNCLEAR_FIELDS_FOR_NEW_PHOTO = 3;

type PaperMedicine = NonNullable<PaperReply["result"]["medicines"]>[number];

/** "today" is the date in India, such as 2026-12-27. */
export function buildPaperDraft(paper: PaperReply, today: string) {
  const reply = paper.result.paper_type === "other" ? leaveOutCare(paper) : paper;
  const { result } = reply;
  const unclearFields = findUnclearFields(reply);
  const date = readWrittenDate(result.date);
  // A misread year such as 2062 would make this paper the latest one for ever.
  const isInFuture = date !== null && date > today;

  return {
    paperType: result.paper_type,
    patientName: result.patient_name ?? null,
    date,
    dateWritten: result.date ?? null,
    dateNeedsCheck: date === null || isInFuture || unclearFields.includes("date"),
    doctor: result.doctor ?? null,
    medicines: (result.medicines ?? []).map((medicine, row) =>
      buildMedicineDraft(medicine, `medicines.${row}`, unclearFields),
    ),
    results: result.results ?? [],
    nextVisit: readWrittenDate(result.next_visit),
    nextVisitWritten: result.next_visit ?? null,
    unclearFields,
    shouldAskForClearerPhoto: unclearFields.length >= UNCLEAR_FIELDS_FOR_NEW_PHOTO,
  };
}

/** The date decides which prescription is the latest, so an unclear one needs a person's answer. */
export function canSavePaper(draft: { dateNeedsCheck: boolean }, dateFromPerson: string | null) {
  return !draft.dateNeedsCheck || dateFromPerson !== null;
}

/** A pharmacy bill names medicines too, but it doesn't say what someone should take. */
function leaveOutCare({ result, annotations }: PaperReply): PaperReply {
  return { result: { ...result, doctor: null, medicines: [] }, annotations };
}

function buildMedicineDraft(medicine: PaperMedicine, path: string, unclearFields: string[]) {
  const { times, needsCheck } = readTimes(medicine.times);
  const isUnclear = (key: string) => unclearFields.includes(`${path}.${key}`);

  return {
    name: medicine.name ?? null,
    strength: medicine.strength ?? null,
    times,
    timesWritten: medicine.times ?? null,
    timesNeedCheck: needsCheck || isUnclear("times"),
    food: medicine.food ?? null,
    days: countDays(medicine.days),
    purpose: cleanPurpose(medicine.purpose),
    where: medicine.where ?? null,
    needsCheck: isUnclear("name") || isUnclear("strength"),
  };
}

function cleanPurpose(purpose: string | null | undefined) {
  return purpose?.replace(/^\s*for\s+/i, "").trim() || null;
}
