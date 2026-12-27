// Gets the written answer from Sarvam, checks it, and puts it in the chosen language.

import { fillBlanks, parseAnswer, type Blanks } from "@/server/ask/check-answer";
import { fillForm } from "@/server/sarvam/fill-form";
import { requestAnswer, type AnswerFacts } from "@/server/sarvam/request-answer";
import { requestSpokenTranslation } from "@/server/sarvam/request-spoken-translation";
import type { Language } from "@/shared/languages";
import type { AnswerKindName } from "@/server/sarvam/answer-kinds";

/** Null when Sarvam can't be reached, or breaks a rule twice. The records are still shown. */
export async function writeAnswer(kind: AnswerKindName, facts: AnswerFacts, blanks: Blanks) {
  return fillForm(
    (problem) => requestAnswer(kind, facts, problem),
    (reply) => parseAnswer(reply, facts, keepBlanksFor(kind, facts, blanks)),
  ).catch(() => null);
}

/**
 * Only the chosen records can be filled in. Times are for questions about medicines: in the others,
 * they made answers long.
 */
export function keepBlanksFor(kind: AnswerKindName, { people }: AnswerFacts, blanks: Blanks) {
  const chosenIds = people
    .flatMap(({ medicines, tests }) => [...medicines, ...tests])
    .map(({ id }) => id);

  return Object.fromEntries(
    Object.entries(blanks).filter(([label]) => {
      const [id, when] = label.split(".");
      return chosenIds.includes(id) && (!when || kind === "medicines");
    }),
  );
}

/** Each text is null when its translation failed, or changed a medicine, a dose or a result. */
export async function translateAnswer(
  texts: string[],
  facts: AnswerFacts,
  blanks: Blanks,
  language: Language,
): Promise<(string | null)[]> {
  return Promise.all(
    texts.map(async (text) => {
      const filled = fillBlanks(text, blanks);
      const translated = await requestSpokenTranslation(filled, language).catch(() => null);

      return translated && isUnchanged(filled, translated, facts) ? translated : null;
    }),
  );
}

/** No translation may touch a medicine's name or any number. "50 mg" also contains a "5". */
export function isUnchanged(text: string, translated: string, { people }: AnswerFacts) {
  const names = people.flatMap(({ medicines }) => medicines.map(({ name }) => name));

  return (
    names.every((name) => !text.includes(name) || translated.includes(name)) &&
    String(listNumbers(text)) === String(listNumbers(translated))
  );
}

/** Sorted, because another language may say them in another order. */
function listNumbers(text: string) {
  return (text.match(/\p{N}+(?:[.,/]\p{N}+)*/gu) ?? []).sort();
}
