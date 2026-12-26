import { expect, it } from "vitest";
import { prepareReview } from "@/server/papers/prepare-review";
import { paperDraftSchema } from "@/shared/schemas/paper";
import type { PaperMeaning } from "@/server/papers/understand-paper";
import type { PaperReply } from "@/server/sarvam/paper-fields";

const TODAY = "2026-12-27";
const SURE = { confidence: 0.99 };
const UNSURE = { confidence: 0.4 };

function createReply(
  result: Partial<PaperReply["result"]>,
  annotations: Record<string, unknown> = {},
): PaperReply {
  return {
    result: {
      paper_type: "prescription",
      patient_name: "Mrs. Akhila R",
      date: "12/12/2026",
      doctor: { name: "Dr. Kumar" },
      medicines: [],
      results: [],
      ...result,
    },
    annotations: { date: SURE, patient_name: SURE, doctor: { name: SURE }, ...annotations },
  };
}

const MEDICINE = { name: "Amlodipine", strength: "5 mg", times: "1-0-0", food: "after food" };
const UNDERSTOOD = { times: ["morning"], food: "after", days: "" } as const;

function createMeaning(changes: Partial<PaperMeaning> = {}): PaperMeaning {
  return {
    medicines: [{ ...UNDERSTOOD, times: ["morning"] }],
    testKinds: [],
    possiblePeople: ["paati"],
    possibleDoctors: [],
    ...changes,
  };
}

const ALL_SURE = { name: SURE, strength: SURE, times: SURE, food: SURE, days: SURE };

it("marks nothing on a paper that was easy to read", () => {
  const draft = prepareReview(
    createReply({ medicines: [MEDICINE] }, { medicines: [ALL_SURE] }),
    createMeaning(),
    TODAY,
    true,
  );

  expect(paperDraftSchema.parse(draft)).toMatchObject({
    type: "prescription",
    date: "2026-12-12",
    detailsNeedCheck: false,
    medicines: [{ name: "Amlodipine", times: ["morning"], food: "after", needsCheck: false }],
  });
});

it.each([
  ["an unsure strength", MEDICINE, { ...ALL_SURE, strength: UNSURE }, {}],
  ["a missing name", { ...MEDICINE, name: null }, ALL_SURE, {}],
  ["times Sarvam can't explain", MEDICINE, ALL_SURE, { times: [] }],
  ["food words it can't explain", MEDICINE, ALL_SURE, { food: "" }],
  ["days it can't explain", { ...MEDICINE, days: "5-7 days" }, ALL_SURE, {}],
  ["unsure days", { ...MEDICINE, days: "7 days" }, { ...ALL_SURE, days: UNSURE }, { days: "7" }],
] as const)("must be checked after %s", (_reason, medicine, confidence, understood) => {
  const { times, food, days } = { ...UNDERSTOOD, ...understood };
  const draft = prepareReview(
    createReply({ medicines: [medicine] }, { medicines: [confidence] }),
    createMeaning({ medicines: [{ times: [...times], food, days }] }),
    TODAY,
    true,
  );

  expect(draft.medicines[0].needsCheck).toBe(true);
});

it("must be checked without a doctor, or with a date in the future", () => {
  const isChecked = (result: Partial<PaperReply["result"]>) =>
    prepareReview(createReply(result), createMeaning(), TODAY, true).detailsNeedCheck;

  expect(isChecked({ doctor: null })).toBe(true);
  expect(isChecked({ date: "12/12/2062" })).toBe(true);
});

it("asks which kind when a sugar test doesn't say", () => {
  const sure = { test: SURE, value: SURE, unit: SURE };
  const draft = prepareReview(
    createReply(
      {
        paper_type: "lab_report",
        doctor: { hospital: "City Lab" },
        results: [
          { test: "Blood sugar", value: "132", unit: "mg/dL" },
          { test: "Urine protein", value: "Negative", unit: null },
        ],
      },
      { doctor: { hospital: SURE }, results: [sure, sure] },
    ),
    createMeaning({ testKinds: ["", "lab"] }),
    TODAY,
    true,
  );

  expect(draft.detailsNeedCheck).toBe(false);
  expect(draft.results).toMatchObject([
    { kind: "", needsCheck: true },
    { kind: "lab", value: "Negative", unit: "", needsCheck: false },
  ]);
});

it("saves no medicines from a bill, and warns when a page is missing", () => {
  const bill = prepareReview(
    createReply({ paper_type: "other", medicines: [MEDICINE] }),
    createMeaning(),
    TODAY,
    false,
  );

  expect(bill).toMatchObject({ type: "", medicines: [], shouldAskForClearerPhoto: true });
});
