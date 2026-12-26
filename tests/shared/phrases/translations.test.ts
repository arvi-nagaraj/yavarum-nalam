// Every language has every text, with the same blanks, so no screen can show a hole.

import { describe, expect, it } from "vitest";
import { findTranslationProblem, matchFullStop } from "@/scripts/sarvam/check-translation";
import { loadPhrases } from "@/server/language/load-phrases";
import { languageSchema } from "@/shared/languages";
import corrections from "@/shared/phrases/corrections.json";

function listTexts(value: unknown, id = ""): [string, string][] {
  return typeof value === "string"
    ? [[id, value]]
    : Object.entries(value as object).flatMap(([name, part]) => listTexts(part, `${id}.${name}`));
}

const findBlanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).toSorted();
const english = listTexts(loadPhrases("en"));
const englishById = Object.fromEntries(english);

describe.each(["ta", "kn", "hi"] as const)("the words in %s", (language) => {
  const texts = Object.fromEntries(listTexts(loadPhrases(language)));

  it("cover every English text, with the same blanks", () => {
    expect(Object.keys(texts).toSorted()).toEqual(english.map(([id]) => id).toSorted());

    for (const [id, text] of english) {
      expect(findBlanks(texts[id]), id).toEqual(findBlanks(text));
      expect(matchFullStop(text, texts[id], language), id).toBe(texts[id]);
    }
  });

  it("use every correction a person made", () => {
    for (const [id, text] of Object.entries(corrections[language])) {
      expect(texts[`.${id}`], id).toBe(matchFullStop(englishById[`.${id}`], text, language));
    }
  });
});

describe("a translation is sent back", () => {
  it.each([
    ["a missing blank", "Save for {name}", "சேமிங்க", "ta"],
    ["a doubled blank", "Save for {name}", "{{name}}-க்கு சேமிங்க", "ta"],
    ["a changed number", "It works for 7 days", "இது 5 நாள் வேலை செய்யும்", "ta"],
    ["a word left in English", "Saved results", "சேமிச்ச results", "ta"],
    ["letters of another language", "Optional", "বিকল্প", "ta"],
    ["written Tamil", "Save", "சேமிக்கவும்", "ta"],
  ])("with %s", (name, source, text, language) => {
    expect(findTranslationProblem(source, text, languageSchema.parse(language))).not.toBeNull();
  });

  it("but not a good one", () => {
    expect(findTranslationProblem("Save for {name}", "{name}-க்கு சேமிங்க", "ta")).toBeNull();
  });
});
