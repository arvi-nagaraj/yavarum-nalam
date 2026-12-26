// Fills our own sentences with facts from the records. No model writes anything here.

import {
  describeMedicineTimes,
  getCaution,
  getOtherDoctors,
} from "@/server/medicines/describe-medicine";
import { formatDate, getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { AskedItems } from "@/server/sarvam/request-items";
import type { AskAnswer } from "@/shared/schemas/ask";

const { answers, medicines: words } = phrases;

export type About = { id: string; name: string };
/** The rows a question means. "missing" is something asked for by name that isn't saved. */
export type Wanted = { scope: "all" | "some" | "missing"; rowIds: string[] };

export function buildMedicinesAnswer(
  person: About,
  medicines: PersonMedicine[],
  { scope, rowIds }: Wanted,
  { topic, time_of_day: timeOfDay, to_date: toDate }: AskedItems,
): AskAnswer {
  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, answers.nothingText(person.name));
  }

  // Only the current list is known, so a question about the past gets that list, and is told so.
  if (toDate && toDate < getToday()) {
    return listMedicines(person.id, answers.medicinesNowTitle(person.name), medicines);
  }

  const picked = scope === "all" ? medicines : medicines.filter(({ id }) => rowIds.includes(id));
  const matches = timeOfDay ? picked.filter(({ times }) => times.includes(timeOfDay)) : picked;
  const asked = topic ?? timeOfDay;

  // Something we can't match is not proof that nothing is recorded, so everything is shown.
  if (matches.length === 0) {
    const title = answers.noMatchTitle(person.name, asked ?? answers.thatMedicine);
    return listMedicines(person.id, title, medicines);
  }

  if (scope === "all" || !topic) {
    const isEverything = matches.length === medicines.length;
    const title =
      asked && !isEverything
        ? answers.medicinesForTitle(person.name, asked)
        : answers.medicinesTitle(person.name);
    return listMedicines(person.id, title, matches);
  }

  const labels = matches.map(({ name, purpose }) => `${name} ${purpose ?? ""}`);
  const title = getMatchTitle(topic, labels, answers.medicinesForTitle(person.name, topic));
  return listMedicines(person.id, title, matches);
}

/**
 * Sarvam matches by meaning, so "thyroid" can find "TSH". When the words themselves don't match,
 * the title says that this is the closest, and a wrong match can't pass for what was asked.
 */
export function getMatchTitle(topic: string, labels: (string | null)[], exactTitle: string) {
  const topicWords = topic.toLowerCase().match(/[\p{L}\p{M}\d]+/gu) ?? [];
  const isExact = labels.every((label) =>
    topicWords.some((word) => label?.toLowerCase().includes(word)),
  );
  return isExact ? exactTitle : answers.closestTitle(topic);
}

/** Which doctor each medicine is from. It names a doctor only for a medicine that was matched. */
export function buildPrescriberAnswer(
  person: About,
  medicines: PersonMedicine[],
  { scope, rowIds }: Wanted,
  { topic }: AskedItems,
): AskAnswer {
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

  const today = getToday();
  const labels = matches.map(({ name, purpose }) => `${name} ${purpose ?? ""}`);
  const exactTitle = answers.prescriberTitle(person.name);

  return {
    kind: "medicines",
    title: scope === "some" && topic ? getMatchTitle(topic, labels, exactTitle) : exactTitle,
    personId: person.id,
    medicines: matches.map((medicine) => ({
      ...describeMedicine(medicine, medicines, today),
      answerLine: describeSource(medicine, today),
    })),
    sources: [],
  };
}

export function buildWhoAnswer(names: string[]): AskAnswer {
  return buildMessage(answers.whoTitle, answers.whoText(names.join(", ")));
}

export function buildAdviceAnswer(): AskAnswer {
  return buildMessage(answers.adviceTitle, answers.adviceText);
}

export function buildUnknownAnswer(): AskAnswer {
  return buildMessage(answers.unknownTitle, answers.unknownText);
}

export function buildMessage(title: string, text: string): AskAnswer {
  return { kind: "message", title, text, phoneNumbers: [] };
}

function listMedicines(personId: string, title: string, medicines: PersonMedicine[]): AskAnswer {
  const today = getToday();

  return {
    kind: "medicines",
    title,
    personId,
    medicines: medicines.map((medicine) => ({
      ...describeMedicine(medicine, medicines, today),
      answerLine: medicine.purpose
        ? `${describeMedicineTimes(medicine)}. ${words.for(medicine.purpose)}`
        : describeMedicineTimes(medicine),
    })),
    sources: [...new Set(medicines.map((medicine) => describeSource(medicine, today)))],
  };
}

function describeMedicine(medicine: PersonMedicine, all: PersonMedicine[], today: string) {
  return {
    id: medicine.id,
    name: [medicine.name, medicine.strength].filter(Boolean).join(" "),
    otherDoctors: getOtherDoctors(medicine, all),
    caution: getCaution(medicine, today),
  };
}

function describeSource(medicine: PersonMedicine, today: string) {
  return phrases.ask.source(
    medicine.doctor_name ?? words.unknownDoctor,
    formatDate(medicine.document_date, today),
  );
}
