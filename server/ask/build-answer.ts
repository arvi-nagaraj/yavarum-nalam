// Fills our own sentences with facts from the records. No model writes anything here.

import {
  describeMedicineTimes,
  getCaution,
  getOtherDoctors,
} from "@/server/medicines/describe-medicine";
import { formatDate, getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AskAnswer } from "@/shared/schemas/ask";

const { answers } = phrases;

// Sarvam sometimes puts "night" in the period, and "today" asks for the same list as "now".
const TIME_OF_DAY = /morning|noon|evening|night/i;
const NOW = /^(now|today|currently)$/i;

export function buildMedicinesAnswer(
  personName: string,
  medicines: PersonMedicine[],
  { topic, period }: Pick<Intent, "topic" | "period">,
): AskAnswer {
  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, answers.nothingText(personName));
  }

  const timeOfDay = period && TIME_OF_DAY.exec(period)?.[0];

  // Only the current list is known, so a question about another time gets that list, and is told so.
  if (period && !timeOfDay && !NOW.test(period)) {
    return listMedicines(answers.medicinesNowTitle(personName), medicines);
  }

  const wanted = topic ?? timeOfDay;

  if (!wanted) {
    return listMedicines(answers.medicinesTitle(personName), medicines);
  }

  const matches = findMatches(medicines, wanted);

  // A topic we can't match is not proof that nothing is recorded, so everything is shown.
  return matches.length > 0
    ? listMedicines(answers.medicinesForTitle(personName, wanted), matches)
    : listMedicines(answers.noMatchTitle(personName, wanted), medicines);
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

function buildMessage(title: string, text: string): AskAnswer {
  return { kind: "message", title, text, phoneNumbers: [] };
}

function listMedicines(title: string, medicines: PersonMedicine[]): AskAnswer {
  const today = getToday();
  const sources = medicines.map((medicine) =>
    phrases.ask.source(
      medicine.doctor_name ?? phrases.medicines.unknownDoctor,
      formatDate(medicine.document_date, today),
    ),
  );

  return {
    kind: "medicines",
    title,
    medicines: medicines.map((medicine) => ({
      id: medicine.id,
      name: [medicine.name, medicine.strength].filter(Boolean).join(" "),
      when: describeMedicineTimes(medicine),
      otherDoctors: getOtherDoctors(medicine, medicines),
      caution: getCaution(medicine, today),
    })),
    sources: [...new Set(sources)],
  };
}

/** Empty unless every part of the topic is matched, so a title never claims too much. */
function findMatches(medicines: PersonMedicine[], topic: string) {
  const matchesByPart = topic
    .toLowerCase()
    .split(/,|&|\/|\band\b|\bor\b|மற்றும்/)
    .filter((part) => part.trim() !== "")
    .map((part) => medicines.filter((medicine) => isAbout(medicine, part)));

  return matchesByPart.every((matches) => matches.length > 0)
    ? medicines.filter((medicine) => matchesByPart.some((matches) => matches.includes(medicine)))
    : [];
}

function isAbout(medicine: PersonMedicine, topic: string) {
  const topicWords = splitWords(topic);
  const labels = [medicine.name, medicine.purpose, ...medicine.times];

  // Whole words only, so "BPH" doesn't match "BP".
  return labels.some(
    (label) => label && splitWords(label.toLowerCase()).every((word) => topicWords.includes(word)),
  );
}

function splitWords(text: string): string[] {
  return text.match(/[\p{L}\p{M}\d]+/gu) ?? [];
}
