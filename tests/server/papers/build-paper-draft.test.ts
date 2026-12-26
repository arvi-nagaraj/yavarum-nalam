import { expect, test } from "vitest";
import { buildPaperDraft, canSavePaper } from "@/server/papers/build-paper-draft";
import type { PaperReply } from "@/server/sarvam/paper-fields";

const PAPER: PaperReply["result"] = {
  paper_type: "prescription",
  patient_name: "Mrs. Akhila R",
  date: "12/12/2026",
  doctor: { name: "Dr. Kumar", phone: "0452 000 0000" },
  medicines: [
    {
      name: "Amlodipine",
      strength: "5 mg",
      times: "OD, morning",
      days: "30 days",
      purpose: "for BP",
    },
  ],
};

/** Builds a reply where every field is certain, except the ones given a lower confidence. */
function buildDraft(changes: Partial<PaperReply["result"]>, unclear: string[] = []) {
  const result = { ...PAPER, ...changes };

  function annotate(value: unknown, path: string): unknown {
    if (typeof value !== "object" || value === null) {
      return { confidence: unclear.includes(path) ? 0.5 : 1 };
    }

    const entries = Object.entries(value).map(([key, child]) => [
      key,
      annotate(child, path ? `${path}.${key}` : key),
    ]);
    return Object.fromEntries(entries);
  }

  return buildPaperDraft({ result, annotations: annotate(result, "") }, "2026-12-27");
}

test("a clear paper can be saved as it is", () => {
  const draft = buildDraft({});

  expect(draft).toMatchObject({ date: "2026-12-12", shouldAskForClearerPhoto: false });
  expect(draft.medicines[0]).toMatchObject({
    timesWritten: "OD, morning",
    daysWritten: "30 days",
    needsCheck: false,
  });
  expect(canSavePaper(draft, null)).toBe(true);
});

test.each([
  ["empty", null, []],
  ["impossible", "31/02/2026", []],
  ["in the future", "14/12/2062", []],
  ["hard to read", "12/12/2026", ["date"]],
])("a date that is %s blocks saving until a person confirms it", (_name, date, unclear) => {
  const draft = buildDraft({ date }, unclear);

  expect(canSavePaper(draft, null)).toBe(false);
  expect(canSavePaper(draft, "2026-12-12")).toBe(true);
});

test.each([
  ["for BP", "BP"],
  ["For sugar", "sugar"],
  ["forearm pain", "forearm pain"],
  [null, null],
])("keeps the purpose of %s as %s", (purpose, expected) => {
  expect(buildDraft({ medicines: [{ purpose }] }).medicines[0].purpose).toBe(expected);
});

test("keeps where a medicine is used, and an empty one needs no check", () => {
  const drops = { name: "Eye drops", strength: "0.5%", times: "1-0-1", where: "both eyes" };
  const tablet = { name: "Calcium", strength: "500 mg", times: "1-0-1", where: null };
  const { medicines } = buildDraft({ medicines: [drops, tablet] });

  expect(medicines.map((medicine) => medicine.where)).toEqual(["both eyes", null]);
  expect(medicines[1]).toMatchObject({ needsCheck: false });
});

test("ignores the doctor and medicines on a paper that is neither prescription nor report", () => {
  expect(buildDraft({ paper_type: "other" })).toMatchObject({ doctor: null, medicines: [] });
});

test("asks for a clearer photo when three fields are unclear, not two", () => {
  const unclear = ["date", "patient_name"];

  expect(buildDraft({}, unclear).shouldAskForClearerPhoto).toBe(false);
  expect(buildDraft({}, [...unclear, "medicines.0.times"]).shouldAskForClearerPhoto).toBe(true);
});

test("names every field that was hard to read", () => {
  const unclear = ["patient_name", "medicines.0.food", "results.0.value"];
  const [medicine] = PAPER.medicines ?? [];
  const draft = buildDraft(
    {
      medicines: [{ ...medicine, food: "after food" }],
      results: [{ test: "HbA1c", value: "7.1", unit: "%" }],
    },
    unclear,
  );

  expect(draft.unclearFields).toEqual(unclear);
});

test.each([null, "", " "])("a strength read as %j needs a check at full confidence", (strength) => {
  const draft = buildDraft({ medicines: [{ name: "Calcium", strength }] });

  expect(draft.medicines[0].needsCheck).toBe(true);
  expect(draft.unclearFields).toEqual(["medicines.0.strength"]);
});

test("keeps the words of a next visit that has no date", () => {
  expect(buildDraft({ next_visit: "After 1 month" })).toMatchObject({
    nextVisit: null,
    nextVisitWritten: "After 1 month",
  });
});
