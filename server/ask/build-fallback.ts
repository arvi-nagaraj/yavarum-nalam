// Our own sentence, for when Sarvam's can't be used. The records under it still answer.

import { ANSWER_KINDS, type AnswerKindName } from "@/server/sarvam/answer-kinds";
import { fill } from "@/shared/phrases/fill";
import { joinNames } from "@/shared/phrases/join-names";
import type { Phrases } from "@/shared/phrases/phrases";
import type { PersonRows } from "@/shared/schemas/ask";

export function buildFallback(
  kind: AnswerKindName,
  person: string | null,
  shown: PersonRows[],
  { answers, language }: Phrases,
) {
  if (ANSWER_KINDS[kind].button === "call_doctor") {
    return answers.adviceText;
  }

  const names = person ? [person] : shown.map(({ name }) => name);

  return shown.length > 0
    ? fill(answers.foundTitle, { person: joinNames(names, language) })
    : answers.unknownText;
}
