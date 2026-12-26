// Finds who a question is about. Returns everyone who fits, so nobody is chosen silently.

import { readFamilyWord } from "@/server/ask/match-name";
import { FAMILY_WORDS } from "@/shared/family-words";
import type { Person } from "@/server/db/types";

const PARENTS = ["mother", "father"];

export function findPeople<Member extends Person>(
  spokenName: string | null,
  speaker: Person,
  people: Member[],
) {
  if (!spokenName) {
    return [];
  }

  const wanted = getStandardName(spokenName);
  const isWanted = (name: string | undefined) =>
    name !== undefined && getStandardName(name) === wanted;
  const wantedRelations = findRelations(wanted);
  const isRelated = (person: Person) =>
    wantedRelations.includes(speaker.relations?.[person.name] ?? "");

  // Someone can be "Mom" to one person and "Paati" to another, even when the family's name for
  // them is "Mom". So the name alone doesn't make them the speaker's mother.
  const isSomeoneElsesParent = (person: Person) =>
    wantedRelations.some((relation) => PARENTS.includes(relation)) &&
    speaker.relations?.[person.name] !== undefined &&
    !isRelated(person);

  // The order matters: the speaker's own word or relation, the name at home, then the full name.
  const nameChecks = [
    (person: Person) => isWanted(speaker.callsThem?.[person.name]) || isRelated(person),
    (person: Person) => isWanted(person.name) && !isSomeoneElsesParent(person),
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

function findRelations(standardName: string) {
  return FAMILY_WORDS.find(({ english }) => english[0] === standardName)?.relations ?? [];
}

/** "Dad" and "father", or "Patti" and "பாட்டி", are the same word. */
function getStandardName(name: string) {
  return readFamilyWord(name) ?? name.trim().toLowerCase();
}
