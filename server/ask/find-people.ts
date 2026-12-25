// Finds who a question is about. Returns everyone who fits, so nobody is chosen silently.

import { readFamilyWord } from "@/server/ask/match-name";
import type { Person } from "@/server/db/types";

export function findPeople(spokenName: string | null, speaker: Person, people: Person[]) {
  if (!spokenName) {
    return [];
  }

  const wanted = getStandardName(spokenName);
  const isWanted = (name: string | undefined) =>
    name !== undefined && getStandardName(name) === wanted;

  // The order matters: the speaker's own word, then the name at home, then the full name.
  const nameChecks = [
    (person: Person) => isWanted(speaker.callsThem?.[person.name]),
    (person: Person) => isWanted(person.name),
    (person: Person) => isWanted(person.fullName) || isWanted(getGivenName(person)),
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

/** "Akhila" for "R Akhila", because a lone letter would match words such as "a". */
export function getGivenName({ fullName }: Person) {
  return fullName.split(/[\s.]+/).find((part) => part.length > 1) ?? fullName;
}

/** "Dad" and "father", or "Patti" and "பாட்டி", are the same word. */
function getStandardName(name: string) {
  return readFamilyWord(name) ?? name.trim().toLowerCase();
}
