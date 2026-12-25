// Answers one question: what is being asked, about whom, and what the records say.

import {
  buildAdviceAnswer,
  buildEmergencyAnswer,
  buildMedicinesAnswer,
  buildUnknownAnswer,
  buildWhoAnswer,
} from "@/server/ask/build-answer";
import { hasEmergencyWords } from "@/server/ask/emergency-words";
import { findPeople, getSpokenName } from "@/server/ask/find-person";
import { readIntent } from "@/server/ask/read-intent";
import {
  getCurrentMedicines,
  getCurrentPerson,
  getFamilyPeople,
  type Person,
} from "@/server/db/sample-records";
import type { AskAnswer } from "@/shared/schemas/ask";

export async function answerQuestion(question: string): Promise<AskAnswer> {
  const [speaker, people] = await Promise.all([getCurrentPerson(), getFamilyPeople()]);

  if (hasEmergencyWords(question)) {
    return buildEmergencyAnswer(findOnlyState(people));
  }

  const intent = await readIntent(question, listKnownNames(speaker, people));

  switch (intent.type) {
    case "ask_emergency":
      return buildEmergencyAnswer(findOnlyState(people));
    case "ask_advice":
      return buildAdviceAnswer();
    case "unknown":
      return buildUnknownAnswer();
    case "ask_medicines": {
      const matches = findPeople(intent.person, speaker, people);

      if (matches.length !== 1) {
        const choices = matches.length > 1 ? matches : people;
        return buildWhoAnswer(choices.map((person) => getSpokenName(person, speaker)));
      }

      const medicines = await getCurrentMedicines(matches[0]);
      return buildMedicinesAnswer(getSpokenName(matches[0], speaker), medicines, intent.topic);
    }
  }
}

function listKnownNames(speaker: Person, people: Person[]) {
  const names = people.flatMap((person) => [
    speaker.callsThem?.[person.name],
    person.name,
    person.fullName.split(" ")[0],
  ]);

  return [...new Set(names.filter((name) => name !== undefined))];
}

/** The question may not name anyone, so a state is used only when the whole family shares it. */
function findOnlyState(people: Person[]) {
  const states = new Set(people.flatMap((person) => person.state ?? []));
  return states.size === 1 ? [...states][0] : undefined;
}
