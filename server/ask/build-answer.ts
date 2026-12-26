// Finds the saved facts for an answer. No model writes anything here.

import {
  createMedicineFacts,
  createPrescriberFacts,
  type AnswerFacts,
} from "@/server/ask/answer-facts";
import { describeMedicine, getCaution } from "@/server/medicines/describe-medicine";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { AskedItems } from "@/server/sarvam/request-items";
import type { AskAnswer, ListAnswer } from "@/shared/schemas/ask";

const { answers } = phrases;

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
): BuiltAnswer {
  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, answers.nothingText(person.name));
  }

  // Only the current list is known, so a question about the past gets that list, and is told so.
  if (toDate && toDate < getToday()) {
    return listMedicines(person.id, answers.medicinesNowTitle(person.name), medicines, medicines);
  }

  const picked = scope === "all" ? medicines : medicines.filter(({ id }) => rowIds.includes(id));
  const matches = timeOfDay ? picked.filter(({ times }) => times.includes(timeOfDay)) : picked;

  // Something we can't match is not proof that nothing is recorded, so everything is shown.
  if (matches.length === 0) {
    const title = answers.noMatchTitle(person.name, topic ?? timeOfDay ?? answers.thatMedicine);
    return listMedicines(person.id, title, medicines, medicines);
  }

  const answer = listMedicines(person.id, answers.foundTitle(person.name), matches, medicines);

  if (isClosest) {
    return { ...answer, sentence: describeClosest(answer.medicines) };
  }

  const today = getToday();
  const current = matches.filter((medicine) => !getCaution(medicine, today));
  const withCaution = matches.filter((medicine) => getCaution(medicine, today));

  // Saying "she takes it" would be wrong here, so the caution on the list does the talking.
  return current.length > 0
    ? { ...answer, facts: createMedicineFacts(person.name, current, timeOfDay, withCaution) }
    : answer;
}

/** Names what was found, so nobody takes it for what they asked about. */
export function describeClosest(found: { name: string }[]) {
  const names = [...new Set(found.map(({ name }) => name))];
  return answers.closestTitle(new Intl.ListFormat("en").format(names));
}

/** Which doctor each medicine is from. It names a doctor only for a medicine that was matched. */
export function buildPrescriberAnswer(
  person: About,
  medicines: PersonMedicine[],
  { scope, rowIds, isClosest }: Wanted,
  { topic }: AskedItems,
): BuiltAnswer {
  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, answers.nothingText(person.name));
  }

  const matches = scope === "all" ? medicines : medicines.filter(({ id }) => rowIds.includes(id));

  // The name of a doctor for the wrong medicine is worse than no answer.
  if (matches.length === 0) {
    return buildMessage(
      answers.notFoundTitle(topic ?? answers.thatMedicine),
      answers.notFoundText(person.name),
    );
  }

  const answer = listMedicines(person.id, answers.foundTitle(person.name), matches, medicines);

  if (isClosest) {
    return { ...answer, sentence: describeClosest(answer.medicines) };
  }

  return { ...answer, facts: createPrescriberFacts(person.name, matches) };
}

export function buildWhoAnswer(names: string[]): AskAnswer {
  return buildMessage(answers.whoTitle, answers.whoText(names.join(", ")));
}

export function buildAdviceAnswer(): AskAnswer {
  return buildMessage(answers.adviceTitle, answers.adviceText);
}

export function buildUnknownAnswer(): AskAnswer {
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
): Extract<ListAnswer, { kind: "medicines" }> {
  const today = getToday();

  return {
    kind: "medicines",
    sentence,
    language: "en",
    nextQuestions: [],
    personId,
    medicines: shown.map((medicine) => describeMedicine(medicine, all, today)),
  };
}
