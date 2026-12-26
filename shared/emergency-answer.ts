// Builds the emergency answer. The screen uses it too, so help never waits for the server.

import { findEmergencyNumbers } from "@/shared/emergency";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";
import type { AskAnswer } from "@/shared/schemas/ask";

export function buildEmergencyAnswer(phrases: Phrases, stateCode?: string): AskAnswer {
  const { hasOwnNumbers, numbers } = findEmergencyNumbers(stateCode);

  return {
    kind: "message",
    title: phrases.answers.emergencyTitle,
    text:
      stateCode && hasOwnNumbers
        ? fill(phrases.answers.emergencyText, { state: phrases.emergency.states[stateCode] })
        : phrases.answers.emergencyTextNoState,
    phoneNumbers: numbers.map(({ service, phoneNumber }) => ({
      label: phrases.emergency[service],
      phoneNumber,
    })),
  };
}
