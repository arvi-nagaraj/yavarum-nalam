import { describe, expect, it } from "vitest";
import { parseLetter, type LetterFacts } from "@/server/sarvam/request-letter";

const FACTS: LetterFacts = {
  people: [
    {
      id: "P1",
      name: "Paati",
      relation: "grandmother",
      news: [{ day: "Saturday", told_to: "you", note: "Knee is better." }],
    },
  ],
};

function isAccepted(paragraph: string, changes = {}) {
  const letter = {
    paragraphs: [paragraph],
    callNext: "P1",
    whatToAsk: "Ask Paati how her knee is.",
    ...changes,
  };
  return parseLetter(JSON.stringify(letter), FACTS, ["Amlodipine"]).success;
}

describe("the Sunday letter", () => {
  it("may tell what the notes say", () => {
    expect(isAccepted("You called Paati on Saturday, and her knee is better.")).toBe(true);
  });

  it.each([
    "On Saturday, Paati stopped her walks.",
    "Yesterday you called Paati.",
    "Paati called you on Saturday.",
    "On Saturday, Paati took Amlodipine.",
    "On Saturday, Paati saw the doctor.",
    "On Saturday, Paati walked for 20 minutes.",
    "On Saturday, Paati went out with Ravi.",
  ])("is refused: %s", (paragraph) => {
    expect(isAccepted(paragraph)).toBe(false);
  });

  it("must name someone from the notes to call next", () => {
    expect(isAccepted("Paati is home.", { callNext: "P9" })).toBe(false);
    expect(isAccepted("Paati is home.", { whatToAsk: "Ask how she is." })).toBe(false);
    expect(isAccepted("Paati is home.", { whatToAsk: "Ask Paati if she is home." })).toBe(false);
  });
});
