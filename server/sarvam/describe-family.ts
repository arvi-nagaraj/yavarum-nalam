// Tells Sarvam who is in the family and which word the speaker uses for each person.

import type { Person } from "@/server/db/types";

export function describeFamily(speaker: Person, people: Person[]) {
  const lines = people.map((person) => {
    const ownWord = speaker.callsThem?.[person.name];
    const called = ownWord ? `, and ${speaker.name} calls them "${ownWord}"` : "";
    const fullName = person.fullName ? `full name ${person.fullName}` : "full name not known";
    return `- ${person.name}: ${fullName}${called}`;
  });

  return [`The speaker is ${speaker.name}. The family:`, ...lines].join("\n");
}
