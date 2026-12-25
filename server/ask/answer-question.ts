// Answers one question: what is being asked, about whom, and what the records say.

import {
  buildAdviceAnswer,
  buildEmergencyAnswer,
  buildMedicinesAnswer,
  buildUnknownAnswer,
  buildWhoAnswer,
} from "@/server/ask/build-answer";
import { hasEmergencyWords } from "@/server/ask/emergency-words";
import { getSpokenName } from "@/server/ask/find-person";
import { readIntent } from "@/server/ask/read-intent";
import { resolvePerson } from "@/server/ask/resolve-person";
import { getCurrentMedicines, getCurrentPerson, getFamilyPeople } from "@/server/db/sample-records";
import type { Person } from "@/server/db/types";
import type { AskAnswer } from "@/shared/schemas/ask";

export async function answerQuestion(
  question: string,
  previousPerson: string | null = null,
): Promise<AskAnswer> {
  const [speaker, people] = await Promise.all([getCurrentPerson(), getFamilyPeople()]);

  if (hasEmergencyWords(question)) {
    return buildEmergencyAnswer(findOnlyState(people));
  }

  const intent = await readIntent(question, speaker, people);

  switch (intent.type) {
    case "ask_emergency":
      return buildEmergencyAnswer(findOnlyState(people));
    case "ask_advice":
      return buildAdviceAnswer();
    case "ask_medicines": {
      const { person, choices } = resolvePerson(question, { speaker, people, previousPerson });

      if (!person) {
        return buildWhoAnswer(choices.map((choice) => getSpokenName(choice, speaker)));
      }

      const medicines = await getCurrentMedicines(person);
      return buildMedicinesAnswer(getSpokenName(person, speaker), medicines, intent.topic);
    }
    // The other types are understood, but their answers aren't built yet.
    default:
      return buildUnknownAnswer();
  }
}

/** The question may not name anyone, so a state is used only when the whole family shares it. */
function findOnlyState(people: Person[]) {
  const states = new Set(people.flatMap((person) => person.state ?? []));
  return states.size === 1 ? [...states][0] : undefined;
}
