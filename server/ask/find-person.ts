// Finds who a question is about. Returns everyone who fits, so nobody is chosen silently.

import type { Person } from "@/server/db/sample-records";

export function findPeople(spokenName: string | null, speaker: Person, people: Person[]) {
  if (!spokenName) {
    return [];
  }

  const wanted = spokenName.trim().toLowerCase();
  const isWanted = (name: string | undefined) => name?.toLowerCase() === wanted;

  // The order matters: the speaker's own word, then the name at home, then the full name.
  const nameChecks = [
    (person: Person) => isWanted(speaker.callsThem?.[person.name]),
    (person: Person) => isWanted(person.name),
    (person: Person) => isWanted(person.fullName) || isWanted(person.fullName.split(" ")[0]),
  ];

  for (const hasName of nameChecks) {
    const matches = people.filter(hasName);

    if (matches.length > 0) {
      return matches;
    }
  }

  return [];
}

export function getSpokenName(person: Person, speaker: Person) {
  return speaker.callsThem?.[person.name] ?? person.name;
}
