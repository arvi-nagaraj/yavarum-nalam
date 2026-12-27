import { describe, expect, it } from "vitest";
import { parseLetter, type LetterFacts } from "@/server/sarvam/request-letter";

const FACTS: LetterFacts = {
  people: [
    {
      id: "P1",
      name: "Paati",
      relation: "grandmother",
      news: [
        { day: "Tuesday", told_to: "Arjun", note: "Knee hurts." },
        { day: "Saturday", told_to: "you", note: "Knee is better." },
      ],
    },
  ],
};

function isAccepted(text: string, changes = {}) {
  const letter = {
    paragraphs: [{ person: "P1", text }],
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
    "On Saturday, you heard what Paati did yesterday.",
    "Paati called you on Saturday.",
    "On Tuesday, Paati told Arjun that her knee hurts.",
    "On Saturday, Paati took Amlodipine.",
    "On Saturday, Paati saw the doctor.",
    "On Saturday, Paati walked for 20 minutes.",
    "On Saturday, Paati went out with Ravi.",
  ])("is refused: %s", (paragraph) => {
    expect(isAccepted(paragraph)).toBe(false);
  });

  it("must name someone from the notes to call next", () => {
    expect(isAccepted("Paati was home on Saturday.", { callNext: "P9" })).toBe(false);
    expect(isAccepted("Paati was home on Saturday.", { whatToAsk: "Ask how she is." })).toBe(false);
    expect(
      isAccepted("Paati was home on Saturday.", { whatToAsk: "Ask Paati if she is home." }),
    ).toBe(false);
  });
});
