import { beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { readRecap } from "@/server/recaps/read-recap";
import { requestRecap } from "@/server/sarvam/request-recap";
import family from "@/server/sample-family/family.json";

vi.mock("@/server/sarvam/request-recap", { spy: true });

const [priya, , , paati] = family.people;
const recap = { text: "BP 124/78, இருமல் இல்ல. My cold is bad.", about: paati, speaker: priya };
const PART = {
  about: "them",
  isTrueNow: true,
  problem: null,
  value: null,
  value2: null,
  unit: null,
};
const PARTS = [
  { ...PART, exactWords: "BP 124/78", kind: "bp", value: 124, value2: 78, unit: "mmHg" },
  { ...PART, exactWords: "இருமல் இல்ல", kind: "problem", problem: "cough", isTrueNow: false },
  {
    ...PART,
    exactWords: "My cold is bad",
    kind: "problem",
    problem: "cold",
    about: "someone_else",
  },
];

beforeEach(() => {
  vi.mocked(requestRecap).mockReset();
});

it("asks again after an empty reply, and keeps only this person's news", async () => {
  vi.mocked(requestRecap)
    .mockResolvedValueOnce(JSON.stringify({ parts: [] }))
    .mockResolvedValueOnce(JSON.stringify({ parts: PARTS }));

  expect(await readRecap(recap)).toMatchObject({ problems: [], readings: [{ value: 124 }] });
  expect(requestRecap).toHaveBeenCalledTimes(2);
});

it("keeps the words as a note when Sarvam is down", async () => {
  vi.mocked(requestRecap).mockRejectedValue(new ApiError("ai_unavailable"));

  expect(await readRecap(recap)).toMatchObject({
    heardText: recap.text,
    readings: [],
    shouldOfferPlainNote: true,
  });
});
