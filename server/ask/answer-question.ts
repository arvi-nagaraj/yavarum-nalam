// Answers one question: what is being asked, about whom, and what the records say.

import {
  buildAdviceAnswer,
  buildMedicinesAnswer,
  buildPrescriberAnswer,
  buildUnknownAnswer,
  buildWhoAnswer,
  type Wanted,
} from "@/server/ask/build-answer";
import { buildResultsAnswer } from "@/server/ask/build-results-answer";
import { findPerson } from "@/server/ask/find-person";
import { getRecords, listSavedItems, type SavedItem } from "@/server/ask/get-saved-items";
import { getSpeakerAndPeople } from "@/server/ask/get-speaker-and-people";
import { readQuestion } from "@/server/ask/read-question";
import { requireFamily } from "@/server/family/get-family";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import type { Person } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AskedItems } from "@/server/sarvam/request-items";
import type { AskAnswer, PreviousAnswer } from "@/shared/schemas/ask";

const RECORD_QUESTIONS: Intent["type"][] = ["ask_medicines", "ask_prescriber", "ask_readings"];

export async function answerQuestion(text: string, previous?: PreviousAnswer): Promise<AskAnswer> {
  const { speaker, people } = getSpeakerAndPeople(await requireFamily());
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
    return buildEmergencyAnswer(findOnlyState(people));
  }

  if (intent?.type === "ask_advice") {
    return buildAdviceAnswer();
  }

  // The other types are understood, but their answers aren't built yet.
  if (!intent || !asked || !RECORD_QUESTIONS.includes(intent.type)) {
    return buildUnknownAnswer();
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
    return buildWhoAnswer(choices.map((choice) => getSpokenName(choice, speaker)));
  }

  const about = { id: person.id, name: getSpokenName(person, speaker) };
  const wanted = chooseRows(picked, asked, person.id);

  if (intent.type === "ask_readings") {
    return buildResultsAnswer(about, own.tests, wanted, asked);
  }

  return intent.type === "ask_prescriber"
    ? buildPrescriberAnswer(about, own.medicines, wanted, asked)
    : buildMedicinesAnswer(about, own.medicines, wanted, asked);
}

/** Drops anything that isn't this person's. What was asked for by name is then "missing". */
export function chooseRows(picked: SavedItem[], { topic }: AskedItems, personId: string): Wanted {
  const rowIds = picked.filter((item) => item.personId === personId).flatMap((item) => item.rowIds);

  if (picked.length === 0 && !topic) {
    return { scope: "all", rowIds: [] };
  }

  return { scope: rowIds.length > 0 ? "some" : "missing", rowIds };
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
