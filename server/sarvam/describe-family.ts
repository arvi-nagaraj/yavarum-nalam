// Tells Sarvam who is in the family and which word the speaker uses for each person.

import type { Person } from "@/server/db/sample-records";

export function describeFamily(speaker: Person, people: Person[]) {
  const lines = people.map((person) => {
    const ownWord = speaker.callsThem?.[person.name];
    const called = ownWord ? `, and ${speaker.name} calls them "${ownWord}"` : "";
    return `- ${person.name}: full name ${person.fullName}${called}`;
  });

  return [`The speaker is ${speaker.name}. The family:`, ...lines].join("\n");
}
