// Builds the emergency answer. The screen uses it too, so help never waits for the server.

import { findEmergencyNumbers } from "@/shared/emergency";
import { phrases } from "@/shared/phrases/en";
import type { AskAnswer } from "@/shared/schemas/ask";

export function buildEmergencyAnswer(stateCode?: string): AskAnswer {
  const { stateName, numbers } = findEmergencyNumbers(stateCode);

  return {
    kind: "message",
    title: phrases.answers.emergencyTitle,
    text: stateName
      ? phrases.answers.emergencyText(stateName)
      : phrases.answers.emergencyTextNoState,
    phoneNumbers: numbers.map(({ service, phoneNumber }) => ({
      label: phrases.emergency[service],
      phoneNumber,
    })),
  };
}
