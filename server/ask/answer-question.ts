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
import { getSpokenName } from "@/server/ask/find-people";
import { getRecords, listSavedItems, type SavedItem } from "@/server/ask/get-saved-items";
import { getSpeakerAndPeople } from "@/server/ask/get-speaker-and-people";
import { readIntent, UNKNOWN_INTENT } from "@/server/ask/read-intent";
import { resolvePerson } from "@/server/ask/resolve-person";
import { requireFamily } from "@/server/family/get-family";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import { hasEmergencyWords } from "@/shared/emergency-words";
import type { Person } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AskAnswer, PreviousAnswer } from "@/shared/schemas/ask";

const RECORD_QUESTIONS: Intent["type"][] = ["ask_medicines", "ask_prescriber", "ask_readings"];

export async function answerQuestion(text: string, previous?: PreviousAnswer): Promise<AskAnswer> {
  const { speaker, people } = getSpeakerAndPeople(await requireFamily());
  const records = await getRecords(people);
  const items = listSavedItems(records);
  const shownItems = items.filter(({ rowIds }) =>
    rowIds.some((id) => previous?.rowIds.includes(id)),
  );

  const hasWords = hasEmergencyWords(text);
  const intent = await readIntent({ text, speaker, people, items, shownItems }).catch(
    (error: unknown): Intent => {
      // When Sarvam is down or today's limit is reached, the words alone are enough for the numbers.
      if (hasWords) {
        return { ...UNKNOWN_INTENT, type: "ask_emergency" };
      }

      throw error;
    },
  );
  const isAboutRecords = RECORD_QUESTIONS.includes(intent.type);

  // Only a clear question about records outranks the words: "She fell last month, what does she take?"
  if (intent.type === "ask_emergency" || (hasWords && !isAboutRecords)) {
    return buildEmergencyAnswer(findOnlyState(people));
  }

  if (intent.type === "ask_advice") {
    return buildAdviceAnswer();
  }

  // The other types are understood, but their answers aren't built yet.
  if (!isAboutRecords) {
    return buildUnknownAnswer();
  }

  const isAboutShown = intent.points_back && shownItems.length > 0;
  const picked = isAboutShown ? shownItems : findPicked(items, intent);
  const previousPerson = people.find(({ id }) => id === previous?.personId);
  const found = resolvePerson(text, { speaker, people, previousPerson: previousPerson?.name });
  const isStillAboutPrevious = found.isNobodyNamed && belongsTo(picked, previousPerson);
  const person = found.person ?? (isStillAboutPrevious ? previousPerson : null);
  const own = records.find((entry) => entry.person === person);

  if (!person || !own) {
    return buildWhoAnswer(found.choices.map((choice) => getSpokenName(choice, speaker)));
  }

  const about = { id: person.id, name: getSpokenName(person, speaker) };
  const wanted: Wanted = {
    scope: isAboutShown ? "some" : intent.scope,
    rowIds: picked.filter((item) => item.personId === person.id).flatMap(({ rowIds }) => rowIds),
  };

  if (intent.type === "ask_readings") {
    return buildResultsAnswer(about, own.tests, wanted, intent);
  }

  return intent.type === "ask_prescriber"
    ? buildPrescriberAnswer(about, own.medicines, wanted, intent)
    : buildMedicinesAnswer(about, own.medicines, wanted, intent);
}

/** Sarvam sometimes says "missing" and still picks something. Then the pick is not trusted. */
function findPicked(items: SavedItem[], intent: Intent) {
  return intent.scope === "missing"
    ? []
    : items.filter(({ label }) => intent.items.includes(label));
}

/** "Who prescribed that tablet?" names nobody, but the tablet was on the last answer. */
function belongsTo(picked: SavedItem[], person: { id: string } | undefined) {
  return picked.length > 0 && picked.every(({ personId }) => personId === person?.id);
}

/** The question may not name anyone, so a state is used only when the whole family shares it. */
function findOnlyState(people: Person[]) {
  const states = new Set(people.flatMap((person) => person.state ?? []));
  return states.size === 1 ? [...states][0] : undefined;
}
