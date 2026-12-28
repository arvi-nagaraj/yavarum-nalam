// What the check screen holds while someone corrects a paper, and what still stops them saving.

import { removeTitle } from "@/shared/remove-title";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";
import type { SavedDoctor } from "@/server/papers/get-papers";
import type {
  CheckedPaper,
  DoctorDetails,
  MedicineDetails,
  PaperDraft,
  ReadingKind,
  ResultDetails,
} from "@/shared/schemas/paper";

type Checkable = { id: string; needsCheck: boolean };
export type ReviewMedicine = MedicineDetails & Checkable;
export type ReviewResult = ResultDetails & Checkable;

export type PaperReview = {
  type: PaperDraft["type"];
  personId: string;
  patientName: string;
  possiblePeople: PaperDraft["possiblePeople"];
  possibleDoctors: PaperDraft["possibleDoctors"];
  date: string;
  detailsNeedCheck: boolean;
  doctor: DoctorDetails;
  /** A saved doctor's id, "new" for a different one, or "" when nobody has said yet. */
  doctorChoice: string;
  medicines: ReviewMedicine[];
  results: ReviewResult[];
};

export type PersonChoice = {
  id: string;
  name: string;
  fullName: string | null;
  relation: string | null;
};

const EMPTY_DRAFT: PaperDraft = {
  type: "",
  patientName: "",
  possiblePeople: null,
  possibleDoctors: null,
  date: "",
  nextVisit: "",
  detailsNeedCheck: true,
  doctor: { name: "", specialty: "", hospital: "", address: "", phone: "" },
  medicines: [],
  results: [],
  shouldAskForClearerPhoto: false,
};

export function startReview(draft: PaperDraft | null, people: PersonChoice[]): PaperReview {
  const details = draft ?? EMPTY_DRAFT;

  return {
    ...details,
    personId: suggestPerson(details.possiblePeople, people),
    doctorChoice: "",
    medicines: details.medicines.map((medicine) => ({ ...medicine, id: crypto.randomUUID() })),
    results: details.results.map((result) => ({ ...result, id: crypto.randomUUID() })),
  };
}

/** Suggests someone only when exactly one person fits. Otherwise a person must choose. */
function suggestPerson(possiblePeople: string[] | null, people: PersonChoice[]) {
  const fits = people.filter(({ id }) => possiblePeople?.includes(id));

  return fits.length === 1 ? fits[0].id : "";
}

/** True when a person's papers usually carry another name than this one. */
export function isOtherName(
  { patientName, possiblePeople }: Pick<PaperReview, "patientName" | "possiblePeople">,
  { id, fullName }: PersonChoice,
) {
  return Boolean(
    fullName && patientName && !possiblePeople?.includes(id) && !isSameName(fullName, patientName),
  );
}

/**
 * The family's doctors who might be the one on this paper. If Sarvam couldn't say, it could be any
 * of them, and asking is safer than saving the same doctor twice.
 */
export function findSameDoctors({ doctor, possibleDoctors }: PaperReview, doctors: SavedDoctor[]) {
  if (doctor.name.trim() === "") {
    return [];
  }

  return doctors.filter(
    ({ id, name }) =>
      possibleDoctors === null || possibleDoctors.includes(id) || isSameName(name, doctor.name),
  );
}

/** Only for names written the same way. Sarvam compares the rest. */
function isSameName(firstName: string, secondName: string) {
  const [first, second] = [firstName, secondName].map((name) =>
    removeTitle(name).toLowerCase().replace(/\.$/, ""),
  );

  return first === second;
}

/**
 * A wrong match would mix two doctors' lists. So only the same name at the same clinic counts by
 * itself, and anything less gives "" until a person answers.
 */
export function getDoctorChoice(review: PaperReview, doctors: SavedDoctor[]) {
  const sameDoctors = findSameDoctors(review, doctors);

  if (sameDoctors.length === 0) {
    return "new";
  }

  if (review.doctorChoice === "new" || sameDoctors.some(({ id }) => id === review.doctorChoice)) {
    return review.doctorChoice;
  }

  const isEqual = (first: string | null, second: string) =>
    first?.trim().toLowerCase() === second.trim().toLowerCase();
  const sureDoctors = sameDoctors.filter(
    ({ name, hospital }) =>
      isEqual(name, review.doctor.name) && isEqual(hospital, review.doctor.hospital),
  );

  return sureDoctors.length === 1 ? sureDoctors[0].id : "";
}

/** The first thing left to do, as the words on the button. Null when the paper can be saved. */
export function findNextStep(
  review: PaperReview,
  doctors: SavedDoctor[],
  today: string,
  { check }: Phrases,
) {
  const { first } = check;

  if (review.type === "") {
    return first.type;
  }

  if (review.personId === "") {
    return first.person;
  }

  if (!isDateValid(review.date, today)) {
    return first.date;
  }

  const isPrescription = review.type === "prescription";

  if (review.detailsNeedCheck) {
    return isPrescription ? first.details : first.lab;
  }

  if (isPrescription && getDoctorChoice(review, doctors) === "") {
    return first.doctor;
  }

  return isPrescription
    ? findUncheckedMedicine(review.medicines, check)
    : findUncheckedResult(review.results, check);
}

function findUncheckedMedicine(medicines: ReviewMedicine[], check: Phrases["check"]) {
  const unchecked = medicines.find(
    (medicine) => medicine.needsCheck || !isMedicineFilled(medicine),
  );

  if (unchecked) {
    return fill(check.first.item, { name: unchecked.name.trim() || check.newMedicine });
  }

  return medicines.length === 0 ? check.first.medicines : null;
}

function findUncheckedResult(results: ReviewResult[], check: Phrases["check"]) {
  const unchecked = results.find((result) => result.needsCheck || !isResultFilled(result));

  if (unchecked) {
    return fill(check.first.item, { name: unchecked.label.trim() || check.newResult });
  }

  return results.length === 0 ? check.first.results : null;
}

/** The row for the date and the doctor or lab. The other rows go by the id of what they hold. */
export const DETAILS_ROW = "details";

/** Only what saving needs. A strength or a time may truly not be on the paper. */
export function isRowFilled(review: PaperReview, rowId: string, today: string) {
  if (rowId === DETAILS_ROW) {
    return isDateValid(review.date, today);
  }

  const medicine = review.medicines.find(({ id }) => id === rowId);
  const result = review.results.find(({ id }) => id === rowId);

  return (!medicine || isMedicineFilled(medicine)) && (!result || isResultFilled(result));
}

export function isMedicineFilled(medicine: MedicineDetails) {
  return medicine.name.trim() !== "";
}

export function isResultFilled(result: ResultDetails) {
  return result.label.trim() !== "" && result.value.trim() !== "" && result.kind !== "";
}

/** A date in the future would make this paper the latest one for ever. */
export function isDateValid(date: string, today: string) {
  return date !== "" && date <= today;
}

export function createMedicine(): ReviewMedicine {
  return {
    id: crypto.randomUUID(),
    needsCheck: false,
    name: "",
    strength: "",
    times: [],
    timesWritten: "",
    food: "",
    days: "",
    purpose: "",
    usedOn: "",
  };
}

export function createResult(): ReviewResult {
  return {
    id: crypto.randomUUID(),
    needsCheck: false,
    label: "",
    value: "",
    unit: "",
    kind: "lab",
  };
}

/** Everything here has been checked by findNextStep, and the server checks it again. */
export function prepareToSave(
  review: PaperReview,
  doctors: SavedDoctor[],
  recordId: string,
  allowRepeat: boolean,
): CheckedPaper {
  const { personId, date, patientName } = review;
  const details = { recordId, personId, date, patientName, allowRepeat };

  if (review.type === "lab_report") {
    return {
      ...details,
      type: "lab_report",
      labName: review.doctor.hospital,
      results: review.results.map(({ label, value, unit, kind }) => ({
        label,
        value,
        unit,
        kind: kind as ReadingKind,
      })),
    };
  }

  const doctorChoice = getDoctorChoice(review, doctors);

  return {
    ...details,
    type: "prescription",
    doctorId: doctorChoice === "new" ? null : doctorChoice,
    doctor: review.doctor,
    medicines: review.medicines,
  };
}
