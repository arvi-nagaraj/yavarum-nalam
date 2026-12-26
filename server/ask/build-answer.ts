// Finds the saved facts for an answer. No model writes anything here.

import { joinNames } from "@/shared/phrases/join-names";
import {
  createMedicineFacts,
  createPrescriberFacts,
  type AnswerFacts,
} from "@/server/ask/answer-facts";
import { describeMedicine, getCaution } from "@/server/medicines/describe-medicine";
import { getToday } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { AskedItems } from "@/server/sarvam/request-items";
import type { AskAnswer, ListAnswer } from "@/shared/schemas/ask";

export type About = { id: string; name: string };
type MessageAnswer = Extract<AskAnswer, { kind: "message" }>;
/** With facts, Sarvam may word the answer. Without them, our own sentence is final. */
export type BuiltAnswer = MessageAnswer | (ListAnswer & { facts?: AnswerFacts | null });
/** The rows a question means. "missing" is something asked for by name that isn't saved. */
export type Wanted = {
  scope: "all" | "some" | "missing";
  rowIds: string[];
  /** Found by meaning only, such as "TSH" for "thyroid". */
  isClosest: boolean;
};

export function buildMedicinesAnswer(
  person: About,
  medicines: PersonMedicine[],
  { scope, rowIds, isClosest }: Wanted,
  { topic, time_of_day: timeOfDay, to_date: toDate }: AskedItems,
  phrases: Phrases,
): BuiltAnswer {
  const { answers } = phrases;

  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, fill(answers.nothingText, { person: person.name }));
  }

  // Only the current list is known, so a question about the past gets that list, and is told so.
  if (toDate && toDate < getToday()) {
    return listMedicines(
      person.id,
      fill(answers.medicinesNowTitle, { person: person.name }),
      medicines,
      medicines,
      phrases,
    );
  }

  const picked = scope === "all" ? medicines : medicines.filter(({ id }) => rowIds.includes(id));
  const matches = timeOfDay ? picked.filter(({ times }) => times.includes(timeOfDay)) : picked;

  // Something we can't match is not proof that nothing is recorded, so everything is shown.
  if (matches.length === 0) {
    const title = fill(answers.noMatchTitle, {
      person: person.name,
      topic: topic ?? (timeOfDay ? answers.times[timeOfDay] : answers.thatMedicine),
    });
    return listMedicines(person.id, title, medicines, medicines, phrases);
  }

  const answer = listMedicines(
    person.id,
    fill(answers.foundTitle, { person: person.name }),
    matches,
    medicines,
    phrases,
  );

  if (isClosest) {
    return { ...answer, sentence: describeClosest(answer.medicines, phrases) };
  }

  const today = getToday();
  const current = matches.filter((medicine) => !getCaution(medicine, today, phrases));
  const withCaution = matches.filter((medicine) => getCaution(medicine, today, phrases));

  // Saying "she takes it" would be wrong here, so the caution on the list does the talking.
  return current.length > 0
    ? { ...answer, facts: createMedicineFacts(person.name, current, timeOfDay, withCaution) }
    : answer;
}

/** Names what was found, so nobody takes it for what they asked about. */
export function describeClosest(found: { name: string }[], { answers, language }: Phrases) {
  const names = [...new Set(found.map(({ name }) => name))];
  return fill(answers.closestTitle, { names: joinNames(names, language) });
}

/** Which doctor each medicine is from. It names a doctor only for a medicine that was matched. */
export function buildPrescriberAnswer(
  person: About,
  medicines: PersonMedicine[],
  { scope, rowIds, isClosest }: Wanted,
  { topic }: AskedItems,
  phrases: Phrases,
): BuiltAnswer {
  const { answers } = phrases;

  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, fill(answers.nothingText, { person: person.name }));
  }

  const matches = scope === "all" ? medicines : medicines.filter(({ id }) => rowIds.includes(id));

  // The name of a doctor for the wrong medicine is worse than no answer.
  if (matches.length === 0) {
    return buildMessage(
      fill(answers.notFoundTitle, { topic: topic ?? answers.thatMedicine }),
      fill(answers.notFoundText, { person: person.name }),
    );
  }

  const answer = listMedicines(
    person.id,
    fill(answers.foundTitle, { person: person.name }),
    matches,
    medicines,
    phrases,
  );

  if (isClosest) {
    return { ...answer, sentence: describeClosest(answer.medicines, phrases) };
  }

  return { ...answer, facts: createPrescriberFacts(person.name, matches) };
}

export function buildWhoAnswer(names: string[], { answers }: Phrases): AskAnswer {
  return buildMessage(answers.whoTitle, fill(answers.whoText, { names: names.join(", ") }));
}

export function buildAdviceAnswer({ answers }: Phrases): AskAnswer {
  return buildMessage(answers.adviceTitle, answers.adviceText);
}

export function buildUnknownAnswer({ answers }: Phrases): AskAnswer {
  return { ...buildMessage(answers.unknownTitle, answers.unknownText), isOffTopic: true };
}

export function buildMessage(title: string, text: string): MessageAnswer {
  return { kind: "message", title, text, phoneNumbers: [] };
}

function listMedicines(
  personId: string,
  sentence: string,
  shown: PersonMedicine[],
  all: PersonMedicine[],
  phrases: Phrases,
): Extract<ListAnswer, { kind: "medicines" }> {
  const today = getToday();

  return {
    kind: "medicines",
    sentence,
    language: phrases.language,
    nextQuestions: [],
    personId,
    medicines: shown.map((medicine) => describeMedicine(medicine, all, today, phrases)),
  };
}
