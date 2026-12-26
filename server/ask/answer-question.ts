// Answers one question: what is being asked, about whom, and what the records say.

import {
  buildAdviceAnswer,
  buildMedicinesAnswer,
  buildUnknownAnswer,
  buildWhoAnswer,
} from "@/server/ask/build-answer";
import { getSpokenName } from "@/server/ask/find-people";
import { readIntent } from "@/server/ask/read-intent";
import { resolvePerson } from "@/server/ask/resolve-person";
import {
  getCurrentMedicines,
  getCurrentPerson,
  getFamilyPeople,
} from "@/server/sample-family/sample-records";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import { hasEmergencyWords } from "@/shared/emergency-words";
import type { Person } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";
import type { AskAnswer } from "@/shared/schemas/ask";

const EMERGENCY_INTENT: Intent = {
  type: "ask_emergency",
  person: null,
  topic: null,
  period: null,
  sure: true,
};

export async function answerQuestion(question: string): Promise<AskAnswer> {
  const [speaker, people] = await Promise.all([getCurrentPerson(), getFamilyPeople()]);

  const hasWords = hasEmergencyWords(question);
  const intent = await readIntent(question, speaker, people).catch((error: unknown) => {
    // When Sarvam is down, the words alone are enough to show the numbers.
    if (hasWords) {
      return EMERGENCY_INTENT;
    }

    throw error;
  });

  // Only a clear question about medicines outranks the words: "She fell last month, what does she take?"
  if (intent.type === "ask_emergency" || (hasWords && intent.type !== "ask_medicines")) {
    return buildEmergencyAnswer(findOnlyState(people));
  }

  switch (intent.type) {
    case "ask_advice":
      return buildAdviceAnswer();
    case "ask_medicines": {
      const { person, choices } = resolvePerson(question, { speaker, people });

      if (!person) {
        return buildWhoAnswer(choices.map((choice) => getSpokenName(choice, speaker)));
      }

      const medicines = await getCurrentMedicines(person);
      return buildMedicinesAnswer(getSpokenName(person, speaker), medicines, intent);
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
