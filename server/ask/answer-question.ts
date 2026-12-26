// Answers one question: what is being asked, about whom, and what the records say.

import { getRequestPhrases } from "@/server/language/request-language";
import type { Phrases } from "@/shared/phrases/phrases";
import {
  buildAdviceAnswer,
  buildMedicinesAnswer,
  buildPrescriberAnswer,
  buildUnknownAnswer,
  buildWhoAnswer,
  type About,
  type Wanted,
} from "@/server/ask/build-answer";
import { buildResultsAnswer } from "@/server/ask/build-results-answer";
import { buildNewsAnswer } from "@/server/ask/build-news-answer";
import { findPerson } from "@/server/ask/find-person";
import {
  getRecords,
  listSavedItems,
  type PersonRecords,
  type SavedItem,
} from "@/server/ask/get-saved-items";
import { getSpeakerAndPeople } from "@/server/ask/get-speaker-and-people";
import { readQuestion } from "@/server/ask/read-question";
import { wordAnswer } from "@/server/ask/word-answer";
import { requireFamily } from "@/server/family/get-family";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import type { Person } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AskedItems } from "@/server/sarvam/request-items";
import type { AskAnswer, PreviousAnswer } from "@/shared/schemas/ask";

const RECORD_QUESTIONS: Intent["type"][] = [
  "ask_medicines",
  "ask_prescriber",
  "ask_readings",
  "ask_recent_news",
];

export async function answerQuestion(text: string, previous?: PreviousAnswer): Promise<AskAnswer> {
  const phrases = await getRequestPhrases();
  const family = await requireFamily();
  const { speaker, people } = getSpeakerAndPeople(family);
  const records = await getRecords(people);
  const items = listSavedItems(records);
  const shownItems = items.filter(({ rowIds }) =>
    rowIds.some((id) => previous?.rowIds.includes(id)),
  );

  const { intent, items: asked } = await readQuestion({
    text,
    speaker,
    people,
    previousPersonId: previous?.personId,
    items,
    shownItems,
  });

  if (intent?.type === "ask_emergency") {
    return buildEmergencyAnswer(phrases, findOnlyState(people));
  }

  if (intent?.type === "ask_advice") {
    return buildAdviceAnswer(phrases);
  }

  // The other types are understood, but their answers aren't built yet.
  if (!intent || !asked || !RECORD_QUESTIONS.includes(intent.type)) {
    return buildUnknownAnswer(phrases);
  }

  const isAboutShown = asked.points_back && shownItems.length > 0;
  const picked = isAboutShown
    ? shownItems
    : items.filter(({ label }) => asked.items.includes(label));
  const { person, choices } = findPerson(intent, {
    speaker,
    people,
    previousPersonId: previous?.personId,
    isAboutLastAnswer: isAboutShown || belongsTo(picked, previous?.personId),
  });
  const own = records.find((entry) => entry.person === person);

  if (!person || !own) {
    return buildWhoAnswer(
      choices.map((choice) => getSpokenName(choice, speaker)),
      phrases,
    );
  }

  const about = { id: person.id, name: getSpokenName(person, speaker) };

  if (intent.type === "ask_recent_news") {
    return buildNewsAnswer(text, about, family.people, phrases);
  }

  const wanted = chooseRows(text, picked, asked, person.id);
  const answer = findInRecords(intent.type, own, about, wanted, asked, phrases);

  if (answer.kind === "message" || !answer.facts) {
    return answer;
  }

  const { facts, ...plainAnswer } = answer;

  return wordAnswer(plainAnswer, {
    question: text,
    facts,
    phrases,
    medicineNames: items.filter(({ kind }) => kind === "medicine").map(({ name }) => name),
    hasMedicines: own.medicines.length > 0,
    hasResults: own.tests.length > 0,
  });
}

function findInRecords(
  type: Intent["type"],
  { medicines, tests }: PersonRecords<Person>,
  about: About,
  wanted: Wanted,
  asked: AskedItems,
  phrases: Phrases,
) {
  if (type === "ask_readings") {
    return buildResultsAnswer(about, tests, wanted, asked, phrases);
  }

  return type === "ask_prescriber"
    ? buildPrescriberAnswer(about, medicines, wanted, asked, phrases)
    : buildMedicinesAnswer(about, medicines, wanted, asked, phrases);
}

/** Drops anything that isn't this person's. What was asked for by name is then "missing". */
export function chooseRows(
  question: string,
  picked: SavedItem[],
  { topic }: AskedItems,
  personId: string,
): Wanted {
  const own = picked.filter((item) => item.personId === personId);
  const rowIds = own.flatMap((item) => item.rowIds);

  if (picked.length === 0 && !topic) {
    return { scope: "all", rowIds: [], isClosest: false };
  }

  return {
    scope: rowIds.length > 0 ? "some" : "missing",
    rowIds,
    isClosest: topic !== null && !own.every((item) => isNamed(item, question, topic)),
  };
}

/**
 * Sarvam matches by meaning, so "thyroid" can find "TSH". The question is checked as well as the
 * topic, because Sarvam sometimes gives only "medicine" as the topic of a question that names one.
 */
function isNamed({ name, purpose }: SavedItem, question: string, topic: string) {
  const label = `${name} ${purpose ?? ""}`.toLowerCase();
  const topicWords = topic.toLowerCase().match(/[\p{L}\p{M}\d]+/gu) ?? [];

  return (
    question.toLowerCase().includes(name.toLowerCase()) ||
    topicWords.some((word) => label.includes(word))
  );
}

function getSpokenName(person: Person, speaker: Person) {
  return speaker.callsThem?.[person.name] ?? person.name;
}

/** "Who prescribed that tablet?" names nobody, but the tablet was on the last answer. */
function belongsTo(picked: SavedItem[], previousPersonId: string | undefined) {
  return picked.length > 0 && picked.every(({ personId }) => personId === previousPersonId);
}

/** The question may not name anyone, so a state is used only when the whole family shares it. */
function findOnlyState(people: Person[]) {
  const states = new Set(people.flatMap((person) => person.state ?? []));
  return states.size === 1 ? [...states][0] : undefined;
}
