// Fills our own sentences with facts from the records. No model writes anything here.

import { findEmergencyNumbers } from "@/shared/emergency";
import { phrases } from "@/shared/phrases/en";
import type { Medicine } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AskAnswer } from "@/shared/schemas/ask";

const { answers } = phrases;

// Sarvam sometimes puts "night" in the period, and "today" asks for the same list as "now".
const TIME_OF_DAY = /morning|noon|evening|night/i;
const NOW = /^(now|today|currently)$/i;

export function buildMedicinesAnswer(
  personName: string,
  medicines: Medicine[],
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

export function buildEmergencyAnswer(stateCode: string | undefined): AskAnswer {
  const { stateName, numbers } = findEmergencyNumbers(stateCode);

  return {
    kind: "message",
    title: answers.emergencyTitle,
    text: stateName ? answers.emergencyText(stateName) : answers.emergencyTextNoState,
    phoneNumbers: numbers.map(({ service, phoneNumber }) => ({
      label: phrases.emergency[service],
      phoneNumber,
    })),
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

function buildMessage(title: string, text: string): AskAnswer {
  return { kind: "message", title, text, phoneNumbers: [] };
}

function listMedicines(title: string, medicines: Medicine[]): AskAnswer {
  const sources = medicines.map(({ doctor, prescriptionDate }) =>
    phrases.ask.source(doctor, formatDate(prescriptionDate)),
  );

  return {
    kind: "medicines",
    title,
    medicines: medicines.map((medicine) => ({
      name: `${medicine.name} ${medicine.strength}`,
      when: describeTimes(medicine),
      caution: medicine.onLatestPrescription ? null : answers.notOnLatest(medicine.doctor),
    })),
    sources: [...new Set(sources)],
  };
}

/** Empty unless every part of the topic is matched, so a title never claims too much. */
function findMatches(medicines: Medicine[], topic: string) {
  const matchesByPart = topic
    .toLowerCase()
    .split(/,|&|\/|\band\b|\bor\b|மற்றும்/)
    .filter((part) => part.trim() !== "")
    .map((part) => medicines.filter((medicine) => isAbout(medicine, part)));

  return matchesByPart.every((matches) => matches.length > 0)
    ? medicines.filter((medicine) => matchesByPart.some((matches) => matches.includes(medicine)))
    : [];
}

function isAbout(medicine: Medicine, topic: string) {
  const topicWords = splitWords(topic);
  // An unconfirmed purpose is only a suggestion, so it must never decide an answer.
  const purpose = medicine.purposeConfirmed ? medicine.purpose : null;
  const labels = [medicine.name, purpose, ...medicine.times];

  // Whole words only, so "BPH" doesn't match "BP".
  return labels.some(
    (label) => label && splitWords(label.toLowerCase()).every((word) => topicWords.includes(word)),
  );
}

function splitWords(text: string): string[] {
  return text.match(/[\p{L}\p{M}\d]+/gu) ?? [];
}

function describeTimes({ times, food }: Medicine) {
  if (times.length === 0) {
    return answers.noTime;
  }

  const words = new Intl.ListFormat("en-IN").format(times.map((time) => answers.times[time]));
  const meal = times.length === 1 ? answers.meals[times[0]] : answers.anyMeal;

  return answers.when(words.charAt(0).toUpperCase() + words.slice(1), food, meal);
}

/** The year is shown only when it isn't this year, so an old prescription looks old. */
function formatDate(date: string) {
  const isThisYear = new Date(date).getFullYear() === new Date().getFullYear();

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: isThisYear ? undefined : "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}
