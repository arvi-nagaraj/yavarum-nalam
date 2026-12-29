// Gets the written answer from Sarvam, checks it, and puts it in the chosen language.

import {
  fillBlanks,
  findMissing,
  keepGoodSentences,
  parseAnswer,
  type Blanks,
} from "@/server/ask/check-answer";
import { ANSWER_KINDS, type AnswerKindName } from "@/server/sarvam/answer-kinds";
import { fillForm } from "@/server/sarvam/fill-form";
import { requestAnswer, type AnswerFacts } from "@/server/sarvam/request-answer";
import { requestSpokenTranslation } from "@/server/sarvam/request-spoken-translation";
import type { Language } from "@/shared/languages";

/** The blank for when a medicine is taken, such as {M1.when}. */
const SAYS_WHEN = /\{M\d+\.when\}/;

/** Null when Sarvam can't be reached, or nothing it wrote may be used. The records still show. */
export async function writeAnswer(
  kind: AnswerKindName,
  facts: AnswerFacts,
  allBlanks: Blanks,
  /** Medicines the answer may not leave out. */
  needed: string[] = [],
  /** A test with the real Sarvam gives its own, which saves each reply. */
  request = requestAnswer,
) {
  const blanks = keepBlanksFor(kind, facts, allBlanks);
  let lastReply = "";

  const written = await fillForm(
    (problem) => request(kind, facts, needed, problem),
    (reply) => {
      lastReply = reply;
      const answer = parseAnswer(reply, facts, blanks, needed);

      if (!answer.success) {
        logRefusal(kind, answer.error.issues[0].message);
      }

      return answer;
    },
  ).catch(() => null);

  // Half an answer about changing a medicine could mislead, so there our own sentence is used.
  if (written || ANSWER_KINDS[kind].button === "call_doctor") {
    return written;
  }

  const kept = keepGoodSentences(lastReply, facts, blanks);

  // Half a list of medicines is worse than our own sentence, with the whole list below it.
  return kept && findMissing(kept.answer, needed).length > 0 ? null : kept;
}

/** Names the rule only. The quoted words and numbers could be about someone's health. */
function logRefusal(kind: AnswerKindName, problem: string) {
  console.warn(`ask answer refused, ${kind}: ${problem.replace(/"[^"]*"|\p{N}+/gu, "…")}`);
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
      // Translated in a list, "morning and night" once moved to the next medicine. Names and numbers
      // were unchanged, so no check could see it. Our own sentence and the saved times show instead.
      if (language !== "en" && SAYS_WHEN.test(text)) {
        return null;
      }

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
