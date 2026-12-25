// Fills our own sentences with facts from the records. No model writes anything here.

import { findEmergencyNumbers } from "@/shared/emergency";
import { phrases } from "@/shared/phrases/en";
import type { Medicine } from "@/server/db/sample-records";
import type { AskAnswer } from "@/shared/schemas/ask";

const { answers } = phrases;

export function buildMedicinesAnswer(
  personName: string,
  medicines: Medicine[],
  topic: string | null,
): AskAnswer {
  if (medicines.length === 0) {
    return buildMessage(answers.nothingTitle, answers.nothingText(personName));
  }

  const matches = topic ? medicines.filter((medicine) => isAbout(medicine, topic)) : [];
  // A topic we can't match is not proof that nothing is recorded, so everything is shown.
  const shownMedicines = matches.length > 0 ? matches : medicines;
  const sources = shownMedicines.map(({ doctor, prescriptionDate }) =>
    phrases.ask.source(doctor, formatDate(prescriptionDate)),
  );

  return {
    kind: "medicines",
    title: chooseTitle(personName, topic, matches.length > 0),
    medicines: shownMedicines.map((medicine) => ({
      name: `${medicine.name} ${medicine.strength}`,
      when: describeTimes(medicine),
      caution: medicine.onLatestPrescription ? null : answers.notOnLatest(medicine.doctor),
    })),
    sources: [...new Set(sources)],
  };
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

function chooseTitle(personName: string, topic: string | null, hasMatches: boolean) {
  if (!topic) {
    return answers.medicinesTitle(personName);
  }

  return hasMatches
    ? answers.medicinesForTitle(personName, topic)
    : answers.noMatchTitle(personName, topic);
}

function isAbout(medicine: Medicine, topic: string) {
  const wanted = topic.toLowerCase();
  // An unconfirmed purpose is only a suggestion, so it must never decide an answer.
  const purpose = medicine.purposeConfirmed ? medicine.purpose : null;
  const labels = [medicine.name, purpose, ...medicine.times];

  return labels.some((label) => label && wanted.includes(label.toLowerCase()));
}

function describeTimes({ times, food }: Medicine) {
  if (times.length === 0) {
    return answers.noTime;
  }

  const words = new Intl.ListFormat("en-IN").format(times.map((time) => answers.times[time]));
  const meal = times.length === 1 ? answers.meals[times[0]] : answers.anyMeal;

  return answers.when(words.charAt(0).toUpperCase() + words.slice(1), food, meal);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}
