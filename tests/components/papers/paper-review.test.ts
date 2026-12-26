import { expect, it } from "vitest";
import {
  createMedicine,
  findNextStep,
  getDoctorChoice,
  startReview,
  suggestPerson,
  type PaperReview,
} from "@/components/papers/paper-review";
import { phrases } from "@/shared/phrases/en";

const { first } = phrases.check;
const TODAY = "2026-12-27";
const PAATI = { id: "paati", name: "Paati", fullName: "Akhila R" };
const PRIYA = { id: "priya", name: "Priya", fullName: null };
const DR_KUMAR = { id: "kumar", name: "Dr. Kumar", hospital: "Nalam Clinic" };

function createReview(changes: Partial<PaperReview> = {}): PaperReview {
  return {
    ...startReview(null, []),
    type: "prescription",
    personId: "paati",
    date: "2026-12-12",
    detailsNeedCheck: false,
    doctor: { name: "Dr. Kumar", specialty: "", hospital: "Nalam Clinic", address: "", phone: "" },
    medicines: [{ ...createMedicine(), name: "Amlodipine" }],
    ...changes,
  };
}

it("suggests a person only when one full name fits", () => {
  expect(suggestPerson("Mrs. Akhila R", [PAATI, PRIYA])).toBe("paati");
  expect(suggestPerson("Akhila", [PAATI, { ...PRIYA, fullName: "Akhila Devi" }])).toBe("");
  expect(suggestPerson("Priya R", [PAATI, PRIYA])).toBe("");
  expect(suggestPerson("", [PAATI])).toBe("");
});

it("asks about a doctor unless the name and the clinic are the same", () => {
  const choose = (doctor: Partial<PaperReview["doctor"]>, doctorChoice = "") =>
    getDoctorChoice(
      createReview({ doctor: { ...createReview().doctor, ...doctor }, doctorChoice }),
      [DR_KUMAR],
    );

  expect(choose({})).toBe("kumar");
  expect(choose({ hospital: "Other Clinic" })).toBe("");
  expect(choose({ name: "Dr. R. Kumar" })).toBe("");
  expect(choose({ hospital: "Other Clinic" }, "new")).toBe("new");
  expect(choose({ hospital: "Other Clinic" }, "kumar")).toBe("kumar");
  expect(choose({ name: "Dr. Meena" })).toBe("new");
  expect(choose({ name: "" })).toBe("new");
});

it("can't be saved while anything is unchecked", () => {
  const next = (changes: Partial<PaperReview>) => findNextStep(createReview(changes), [], TODAY);
  const amlodipine = createReview().medicines[0];

  expect(next({})).toBeNull();
  expect(next({ type: "" })).toBe(first.type);
  expect(next({ personId: "" })).toBe(first.person);
  expect(next({ date: "" })).toBe(first.date);
  expect(next({ date: "2026-12-28" })).toBe(first.date);
  expect(next({ detailsNeedCheck: true })).toBe(first.details);
  expect(next({ medicines: [] })).toBe(first.medicines);
  expect(next({ medicines: [{ ...amlodipine, needsCheck: true }] })).toBe(first.item("Amlodipine"));
  expect(next({ medicines: [createMedicine()] })).toBe(first.item(phrases.check.newMedicine));
  expect(next({ type: "lab_report", results: [] })).toBe(first.results);
});
