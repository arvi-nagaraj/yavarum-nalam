// Writes call reminders for made-up people with the real Sarvam, one call each, or two when the first
// breaks a rule. Whether they sound kind, a person must read and say.

import { fillForm } from "@/server/sarvam/fill-form";
import {
  parseReminder,
  requestReminder,
  type ReminderFacts,
} from "@/server/sarvam/request-reminder";
import { getSavedOrNewReply } from "@/tests/ai/get-saved-or-new-reply";

const NEW: ReminderFacts = {
  person: "Appa",
  relation: "father",
  days_since_last_call: null,
  note_after_last_call: null,
};
const cases: Record<string, ReminderFacts> = {
  tomatoes: {
    ...NEW,
    days_since_last_call: 4,
    note_after_last_call: "He is walking every morning. He wants to plant tomatoes.",
  },
  medicine: {
    ...NEW,
    days_since_last_call: 5,
    note_after_last_call: "He started Metformin. His friend Ravi is visiting on Sunday.",
  },
  knee: {
    ...NEW,
    person: "Paati",
    relation: "grandmother",
    days_since_last_call: 6,
    note_after_last_call: "Knee hurts on the stairs. She went to a wedding.",
  },
  new: NEW,
};
/** Each call costs money, so a bad day can't use more than this. */
const MOST_CALLS = 5;

export async function runTest() {
  let calls = 0;

  for (const [name, facts] of Object.entries(cases)) {
    let attempt = 0;
    const form = await fillForm(
      async (problem) => {
        attempt += 1;
        const saved = await getSavedOrNewReply(`reminder5-${name}-${attempt}`, () => {
          calls += 1;

          if (calls > MOST_CALLS) {
            throw new Error(`Stopped after ${MOST_CALLS} calls`);
          }

          return requestReminder(facts, problem);
        });
        return String(saved.reply);
      },
      (reply) => parseReminder(reply, facts),
    );
    console.info(`${name} (${attempt}): ${form?.reminder ?? "NONE"}`);
  }
}
