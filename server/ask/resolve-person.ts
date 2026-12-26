// Works out who a sentence is about from its own words. Sarvam's guess is never used:
// it once named the wrong person, and said it was sure.

import { findPeople, getGivenName } from "@/server/ask/find-people";
import { hasSound, readFamilyWord } from "@/server/ask/match-name";
import type { Person } from "@/server/db/types";

const SHE_OR_HE_IN_TAMIL = /^[அஇ]வ(ங்க|ர|ன|ள(?!வு))/;
const SHE_OR_HE_IN_ENGLISH = /^(she|her|hers|he|him|his)$/i;
const DOCTOR_WORD = /^(dr|doctor|டாக்டர்)$/i;

type Family<Member> = { speaker: Person; people: Member[]; previousPerson?: string | null };

/**
 * Gives the one person meant, or null with the people to choose from. "isNobodyNamed" is true when
 * the text has no name, family word, "she" or "he" at all.
 */
export function resolvePerson<Member extends Person>(
  text: string,
  { speaker, people, previousPerson }: Family<Member>,
) {
  const words = splitWords(text);
  const named = new Set<Member>();
  let hasUnknownFamilyWord = false;

  for (const [index, word] of words.entries()) {
    const familyWord = readFamilyWord(word);

    // A doctor may share a name with someone at home.
    if (!familyWord && DOCTOR_WORD.test(words[index - 1] ?? "")) {
      continue;
    }

    const matches = familyWord
      ? findPeople(familyWord, speaker, people)
      : findByName(word, speaker, people);

    matches.forEach((person) => named.add(person));
    hasUnknownFamilyWord ||= familyWord !== null && matches.length === 0;
  }

  // Filtering the family, not the names, keeps two people who fit the same word.
  const candidates = people.filter((person) => named.has(person));

  // "Amma" from someone who calls nobody Amma: only they know who it is.
  if (hasUnknownFamilyWord) {
    return { person: null, choices: people, isNobodyNamed: false };
  }

  if (candidates.length === 0 && previousPerson && words.some(isSheOrHe)) {
    const previous = people.filter((person) => person.name === previousPerson);
    return {
      person: previous.length === 1 ? previous[0] : null,
      choices: people,
      isNobodyNamed: false,
    };
  }

  return {
    person: candidates.length === 1 ? candidates[0] : null,
    choices: candidates.length > 1 ? candidates : people,
    isNobodyNamed: candidates.length === 0 && !words.some(isSheOrHe),
  };
}

function findByName<Member extends Person>(word: string, speaker: Person, people: Member[]) {
  return people.filter((person) => {
    const names = [speaker.callsThem?.[person.name], person.name, getGivenName(person)];
    // Family words were compared exactly before this, so "பாதி" (half) isn't taken for "Paati".
    return names.some((name) => name && !readFamilyWord(name) && hasSound(word, name));
  });
}

function splitWords(text: string) {
  // "Mother-in-law" stays one word, so she isn't taken for the speaker's mother.
  const joinedText = text.replace(/[\s-]+in[\s-]+law\b/gi, "-in-law");
  return joinedText.match(/[\p{L}\p{M}]+(-in-law)?/gu) ?? [];
}

function isSheOrHe(word: string) {
  return SHE_OR_HE_IN_TAMIL.test(word) || SHE_OR_HE_IN_ENGLISH.test(word);
}
