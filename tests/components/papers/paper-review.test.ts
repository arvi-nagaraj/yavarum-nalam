import { expect, it } from "vitest";
import {
  createMedicine,
  findNextStep,
  getDoctorChoice,
  isOtherName,
  startReview,
  type PaperReview,
} from "@/components/papers/paper-review";
import { phrases } from "@/shared/phrases/en";
import { fill } from "@/shared/phrases/fill";

const { first } = phrases.check;
const TODAY = "2026-12-27";
const PAATI = { id: "paati", name: "Paati", fullName: "Akhila R", relation: null };
const PRIYA = { id: "priya", name: "Priya", fullName: null, relation: null };
const DR_KUMAR = { id: "kumar", name: "Dr. Kumar", hospital: "Nalam Clinic" };

function createReview(changes: Partial<PaperReview> = {}): PaperReview {
  return {
    ...startReview(null, []),
    possibleDoctors: [],
    type: "prescription",
    personId: "paati",
    date: "2026-12-12",
    detailsNeedCheck: false,
    doctor: { name: "Dr. Kumar", specialty: "", hospital: "Nalam Clinic", address: "", phone: "" },
    medicines: [{ ...createMedicine(), name: "Amlodipine" }],
    ...changes,
  };
}

it("suggests a person only when exactly one fits", () => {
  const suggest = (possiblePeople: string[] | null) =>
    startReview(
      { ...createReview(), nextVisit: "", shouldAskForClearerPhoto: false, possiblePeople },
      [PAATI, PRIYA],
    ).personId;

  expect(suggest(["paati"])).toBe("paati");
  expect(suggest(["paati", "priya"])).toBe("");
  expect(suggest([])).toBe("");
  expect(suggest(null)).toBe("");
});

it("warns when a person's papers usually carry another name", () => {
  const isOther = (patientName: string, possiblePeople: string[] | null = null) =>
    isOtherName({ patientName, possiblePeople }, PAATI);

  expect(isOther("Mrs. AKHILA R.")).toBe(false);
  expect(isOther("அகிலா", ["paati"])).toBe(false);
  expect(isOther("Mr. Ramesh K", ["appa"])).toBe(true);
  expect(isOther("")).toBe(false);
});

it("asks about a doctor unless the name and the clinic are the same", () => {
  const choose = (
    doctor: Partial<PaperReview["doctor"]>,
    possibleDoctors: string[] | null = [],
    doctorChoice = "",
  ) =>
    getDoctorChoice(
      createReview({
        doctor: { ...createReview().doctor, ...doctor },
        possibleDoctors,
        doctorChoice,
      }),
      [DR_KUMAR],
    );

  expect(choose({})).toBe("kumar");
  expect(choose({ hospital: "Other Clinic" })).toBe("");
  expect(choose({ name: "Dr. R. Kumar" }, ["kumar"])).toBe("");
  expect(choose({ hospital: "Other Clinic" }, [], "new")).toBe("new");
  expect(choose({ hospital: "Other Clinic" }, [], "kumar")).toBe("kumar");
  expect(choose({ name: "Dr. Meena" })).toBe("new");
  // Sarvam couldn't compare the names, so it asks.
  expect(choose({ name: "Dr. Meena" }, null)).toBe("");
  expect(choose({ name: "" }, null)).toBe("new");
});

it("can't be saved while anything is unchecked", () => {
  const next = (changes: Partial<PaperReview>) =>
    findNextStep(createReview(changes), [], TODAY, phrases);
  const amlodipine = createReview().medicines[0];

  expect(next({})).toBeNull();
  expect(next({ type: "" })).toBe(first.type);
  expect(next({ personId: "" })).toBe(first.person);
  expect(next({ date: "" })).toBe(first.date);
  expect(next({ date: "2026-12-28" })).toBe(first.date);
  expect(next({ detailsNeedCheck: true })).toBe(first.details);
  expect(next({ medicines: [] })).toBe(first.medicines);
  expect(next({ medicines: [{ ...amlodipine, needsCheck: true }] })).toBe(
    fill(first.item, { name: "Amlodipine" }),
  );
  expect(next({ medicines: [createMedicine()] })).toBe(
    fill(first.item, { name: phrases.check.newMedicine }),
  );
  expect(next({ type: "lab_report", results: [] })).toBe(first.results);
});
