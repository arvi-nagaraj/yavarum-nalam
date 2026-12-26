import { beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { understandPaper } from "@/server/papers/understand-paper";
import { requestPaperMeaning } from "@/server/sarvam/request-paper-meaning";
import type { PaperReply } from "@/server/sarvam/paper-fields";

vi.mock("@/server/sarvam/request-paper-meaning", { spy: true });

const FAMILY = {
  people: [
    { id: "priya", fullName: null },
    { id: "paati", fullName: "Akhila R" },
    { id: "appa", fullName: "Ramesh K" },
  ],
  doctors: [{ id: "kumar", name: "Dr. Kumar", hospital: "Nalam Clinic" }],
};

const PAPER: PaperReply = {
  result: {
    paper_type: "prescription",
    patient_name: "Mrs. Akhila R",
    doctor: { name: "Dr. R. Kumar" },
    medicines: [
      { name: "Amlodipine", times: "OD, morning", food: "after food", days: "1 week" },
      { name: "Calcium", times: null, food: null, days: null },
    ],
    results: [{ test: "FBS", value: "128" }],
  },
  annotations: {},
};

const MEANING = {
  medicines: [
    { row: 1, timesWritten: null, amounts: null, times: ["night"], food: "before", days: 5 },
    { row: 0, timesWritten: null, amounts: null, times: ["morning"], food: "after", days: 7 },
  ],
  tests: [{ row: 0, nameWritten: "FBS", whatItMeasures: null, kind: "sugar_fasting" }],
  people: [
    { label: "P1", name: "Akhila R", isSameName: true },
    { label: "P2", name: "Ramesh K", isSameName: false },
    { label: "P9", name: "Nobody", isSameName: true },
  ],
  doctors: [{ label: "D1", name: "Dr. Kumar", isSameName: true }],
};

const reply = (meaning: object) =>
  vi.mocked(requestPaperMeaning).mockResolvedValue(JSON.stringify(meaning));

beforeEach(() => {
  vi.mocked(requestPaperMeaning).mockReset();
});

it("matches Sarvam's rows and labels, and ignores what the paper doesn't say", async () => {
  reply(MEANING);

  expect(await understandPaper(PAPER, FAMILY)).toEqual({
    medicines: [
      { times: ["morning"], food: "after", days: "7" },
      // Sarvam gave times for this one, but nothing was written.
      { times: [], food: "", days: "" },
    ],
    testKinds: ["sugar_fasting"],
    possiblePeople: ["paati"],
    possibleDoctors: ["kumar"],
  });
});

it("never sends the name of a medicine", async () => {
  reply(MEANING);
  await understandPaper(PAPER, FAMILY);

  expect(JSON.stringify(vi.mocked(requestPaperMeaning).mock.calls)).not.toMatch(
    /Amlodipine|Calcium/,
  );
});

it("suggests nobody when the paper has no names", async () => {
  reply(MEANING);
  const result = { ...PAPER.result, patient_name: null, doctor: null };

  expect(await understandPaper({ ...PAPER, result }, FAMILY)).toMatchObject({
    possiblePeople: [],
    possibleDoctors: [],
  });
});

it("leaves out a row that is missing, and an impossible number of days", async () => {
  reply({ ...MEANING, medicines: [{ row: 0, times: [], food: null, days: 4000 }], tests: [] });

  expect(await understandPaper(PAPER, FAMILY)).toMatchObject({
    medicines: [{ times: [], food: "", days: "" }, { times: [] }],
    testKinds: [""],
  });
});

it("leaves everything to a person when Sarvam is down", async () => {
  vi.mocked(requestPaperMeaning).mockRejectedValue(new ApiError("ai_unavailable"));

  expect(await understandPaper(PAPER, FAMILY)).toMatchObject({
    medicines: [{ times: [], food: "", days: "" }, { times: [] }],
    testKinds: [""],
    possiblePeople: null,
    possibleDoctors: null,
  });
});
