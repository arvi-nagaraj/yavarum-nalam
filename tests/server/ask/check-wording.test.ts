import { describe, expect, it } from "vitest";
import { fillNextQuestion, fillSentence } from "@/server/ask/check-wording";
import type { AnswerFacts } from "@/server/ask/answer-facts";
import type { AnswerLanguage } from "@/shared/phrases/answer-words";

const facts: AnswerFacts = {
  blanks: {
    person: () => "Paati",
    medicines: () => "Amlodipine 5 mg",
    when: () => "at night",
  },
  mustUse: ["medicines"],
  plainAnswer: "{person} takes {medicines} {when}.",
  isOneMedicine: true,
};
const fill = (text: string, language: AnswerLanguage = "en") =>
  fillSentence({ language, text }, facts, ["Amlodipine", "Zinc Sulphate"]);

describe("a sentence from Sarvam", () => {
  it("gets its blanks filled, in any language", () => {
    expect(fill("{person} takes {medicines} {when}.")).toBe(
      "Paati takes Amlodipine 5 mg at night.",
    );
    expect(fill("{person} {medicines} tablet சாப்பிடுறாங்க.", "ta")).toContain("Amlodipine 5 mg");
    expect(fill("{person} {medicines} लेती हैं.", "hi")).toContain("Amlodipine 5 mg");
    expect(fill("{person} {medicines} ತಗೋತಾರೆ.", "kn")).toContain("Amlodipine 5 mg");
  });

  it.each([
    ["no medicine", "{person} takes it {when}.", "en"],
    ["an unknown blank", "{person} takes {medicines} from {doctor}.", "en"],
    ["a blank used twice", "{medicines} is {medicines}.", "en"],
    ["a number", "{person} takes 2 {medicines}.", "en"],
    ["a Tamil number", "{person} ௨ {medicines} சாப்பிடுறாங்க.", "ta"],
    ["a saved medicine", "{person} takes {medicines} and zinc sulphate.", "en"],
    ["another name", "{person} takes {medicines} and Metformin.", "en"],
    ["an English name in Tamil", "{person} {medicines}, metformin சாப்பிடுறாங்க.", "ta"],
    ["its own time", "{person} takes {medicines} every morning.", "en"],
    ["its own time in Tamil", "{person} காலையில {medicines} சாப்பிடுறாங்க.", "ta"],
    ["a denial", "{person} does not take {medicines}.", "en"],
    ["a curly denial", "{person} doesn’t take {medicines}.", "en"],
    ["a denial in Hindi", "{person} {medicines} नहीं लेती हैं.", "hi"],
    ["stopped", "{person} stopped {medicines}.", "en"],
    ["a judgement", "{medicines} is safe for {person}.", "en"],
    ["the wrong language", "{person} takes {medicines}.", "ta"],
  ] as const)("is refused with %s", (reason, text, language) => {
    expect(fill(text, language)).toBeNull();
  });
});

describe("a next question", () => {
  const ask = (text: string) => fillNextQuestion({ language: "en", text }, facts, ["Amlodipine"]);

  it("may ask about a time of day", () => {
    expect(ask("What does {person} take at night?")).toBe("What does Paati take at night?");
  });

  it.each([
    "Who gave {medicines}?",
    "Is it safe?",
    "{person} take at night?",
    "Tell me about {person}.",
    "When is {when}?",
  ])("is dropped: %s", (text) => {
    expect(ask(text)).toBeNull();
  });
});
