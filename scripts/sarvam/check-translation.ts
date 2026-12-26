// Finds what a translation got wrong that code can see. People still read the important ones.

import { SCRIPTS } from "@/shared/scripts";
import type { Language } from "@/shared/languages";

const KEEP_IN_ENGLISH = [
  "Nalam AI",
  "AI",
  "Yavarum Nalam",
  "Sarvam",
  "Google",
  "PDF",
  "MB",
  "HbA1c",
  "mg",
];

/** Endings of written Tamil. The app speaks as people do: "சேமிங்க", not "சேமிக்கவும்". */
const WRITTEN_TAMIL = /(?:ுங்கள்|வும்|உங்கள்|நீங்கள்|நாங்கள்|அவர்கள்|வில்லை|கிறது|கிறார்|கிறோம்)(?![\p{L}\p{M}])/u;

/** On the landing page. Medicine names are never translated. */
const MEDICINE_IN_EXAMPLE = "Paracetamol";

/** Null when nothing is wrong. */
export function findTranslationProblem(english: string, text: string, language: Language) {
  if (listBlanks(english) !== listBlanks(text) || text.includes("{{")) {
    return `Use exactly these blanks: ${listBlanks(english) || "none"}.`;
  }

  const missing = KEEP_IN_ENGLISH.filter((word) => english.includes(word) && !text.includes(word));

  if (missing.length > 0) {
    return `Keep in English letters: ${missing.join(", ")}.`;
  }

  // "1 person" may become "one person", but any other number is a fact.
  const numbers = (english.match(/\d{2,}|[2-9]/g) ?? []).filter((number) => !text.includes(number));

  if (numbers.length > 0) {
    return `Keep these numbers: ${numbers.join(", ")}.`;
  }

  const ownWords = KEEP_IN_ENGLISH.reduce((rest, word) => rest.replaceAll(word, ""), text)
    .replace(/\{\w+\}/g, "")
    .replace(MEDICINE_IN_EXAMPLE, "");
  const strangers = [...ownWords.matchAll(/\p{L}+/gu)]
    .map(([word]) => word)
    .filter((word) => !SCRIPTS[language].test(word) || /\p{Script=Latin}/u.test(word));

  if (strangers.length > 0) {
    return `Write these in the script of the language: ${strangers.join(", ")}.`;
  }

  const written = language === "ta" ? WRITTEN_TAMIL.exec(text) : null;

  if (written) {
    return `Say it as people speak, with endings such as -ங்க, -ல and -து. Not: ${written[0]}.`;
  }

  return text.length > english.length * 2.5 + 25 ? "It is much too long." : null;
}

/** A label or heading has no full stop, and a sentence has one, as in the English. */
export function matchFullStop(english: string, text: string, language: Language) {
  // The note about the author stays in English.
  if (text === english) {
    return text;
  }

  const withoutStop = text.replace(/[.।]+$/, "");
  const stop = language === "hi" ? "।" : ".";

  return english.endsWith(".") && !/[?!]$/.test(withoutStop)
    ? `${withoutStop}${stop}`
    : withoutStop;
}

function listBlanks(text: string) {
  return [...text.matchAll(/\{\w+\}/g)]
    .map(([blank]) => blank)
    .toSorted()
    .join(" ");
}
