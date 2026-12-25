// Finds readings said in a plain way, such as "BP 140/90", in case Sarvam misses one.
// It would rather miss an odd wording than invent a reading.

import type { RecapReply } from "@/server/sarvam/request-recap";

type Reading = RecapReply["readings"][number];

const BP =
  /(?:\bbp\b|blood pressure|பிபி|ரத்த அழுத்தம்)[^\d.!?]{0,25}(\d{2,4})\s*(?:\/|over)\s*(\d{2,4})(?!\d)/gi;
// A number followed by one of these is a dose, a time or a count, not a reading.
const NOT_A_READING = String.raw`(?![\d/:]|\s*(?:mg(?!\s*\/)|மணி|நாள|வாரம|மாச|o'?clock|am\b|pm\b|days?|weeks?|times|tablets?|மாத்திரை|வயசு|years?))`;
const SUGAR = new RegExp(
  String.raw`(?:sugar|glucose|சுகர்|சர்க்கரை)(?:(?!tablet|மாத்திரை|medicine|hba1c)[^\d.!?]){0,25}?(\d{2,4})${NOT_A_READING}`,
  "gi",
);
const HBA1C = /hba1c[^\d.!?]{0,20}(\d{1,2}(?:\.\d+)?)(?![\d/])/gi;
const WEIGHT = /(?:weight|weighs|எடை)[^\d.!?]{0,20}(\d{1,3}(?:\.\d+)?)\s*(?:kg|kilo|கிலோ)/gi;

const FASTING = /fasting|empty stomach|வெறும் வயி/i;
const AFTER_FOOD =
  /after (?:food|eating|breakfast|lunch|dinner|a meal)|post ?prandial|\bpp\b|சாப்பி(?:ட்ட|ட்டு)\S*\s*(?:பிறகு|பின்|அப்புறம்)/i;

export function findClearReadings(text: string): Reading[] {
  return [
    ...[...text.matchAll(BP)].map(([exactWords, value, value2]) =>
      buildReading("bp", value, "mmHg", exactWords, value2),
    ),
    ...findSugar(text),
    ...[...text.matchAll(HBA1C)].map(([exactWords, value]) =>
      buildReading("hba1c", value, "%", exactWords),
    ),
    ...[...text.matchAll(WEIGHT)].map(([exactWords, value]) =>
      buildReading("weight", value, "kg", exactWords),
    ),
  ];
}

function findSugar(text: string) {
  // Each reading looks only at its own part of the text, so two sugar tests don't mix.
  let partStart = 0;

  return [...text.matchAll(SUGAR)].map((match) => {
    const end = match.index + match[0].length;
    const before =
      text
        .slice(partStart, end)
        .split(/[.!?\n]/)
        .at(-1) ?? "";
    const after = /^[^\d.!?\n]{0,25}/.exec(text.slice(end))?.[0] ?? "";
    partStart = end;

    return buildReading(
      chooseSugarKind(before) ?? chooseSugarKind(after) ?? "sugar_random",
      match[1],
      "mg/dL",
      match[0],
    );
  });
}

function chooseSugarKind(words: string) {
  const isFasting = FASTING.test(words);
  const isAfterFood = AFTER_FOOD.test(words);

  if (isFasting === isAfterFood) {
    return null;
  }

  return isFasting ? "sugar_fasting" : "sugar_after_food";
}

function buildReading(
  kind: Reading["kind"],
  value: string,
  unit: string,
  exactWords: string,
  value2?: string,
): Reading {
  return { kind, value: Number(value), value2: value2 ? Number(value2) : null, unit, exactWords };
}
