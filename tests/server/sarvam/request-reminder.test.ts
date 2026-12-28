import { expect, it } from "vitest";
import { parseReminder, type ReminderFacts } from "@/server/sarvam/request-reminder";

const facts: ReminderFacts = {
  person: "Paati",
  relation: "grandmother",
  days_since_last_call: 6,
  note_after_last_call: "Knee hurts, and a high fever",
  medicines: [{ name: "Paracetamol", purpose: "knee" }],
};
const isAllowed = (reminder: string, changes: Partial<ReminderFacts> = {}) =>
  parseReminder(JSON.stringify({ aboutPersonNow: null, reminder }), { ...facts, ...changes })
    .success;

it.each([
  "It has been 60 days since you spoke to Paati.",
  "Ask Paati how she is getting on with Insulin.",
  "Tell Paati to stop Paracetamol.",
  "It is okay to skip Paracetamol today, tell Paati.",
  "Her BP is normal, so ask Paati about her day.",
])("refuses, even when there is a note: %s", (reminder) => {
  expect(isAllowed(reminder)).toBe(false);
});

it("allows a kind reminder, with words the note itself has", () => {
  expect(
    isAllowed("It has been 6 days since you spoke to Paati. Ask if she still has a high fever."),
  ).toBe(true);
});

it("can't compare a name from a Tamil note, so it lets one through", () => {
  const note = "ராஜுவோட பேசினாங்க";
  expect(isAllowed("Ask Paati how Raju is.", { note_after_last_call: note })).toBe(true);
});
