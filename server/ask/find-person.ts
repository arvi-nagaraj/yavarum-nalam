// Finds who a question is about. Sarvam says what the words mean, such as "mother" or a name.
// Our code looks up who that is, because Sarvam sometimes picked the wrong person and was sure.

import { getPersonLabel } from "@/server/sarvam/request-intent";
import { RELATIONS } from "@/shared/relations";
import type { Person } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";

type Asked = Pick<Intent, "named_by" | "relation" | "people" | "own_word">;
type Family<Member> = {
  speaker: Person & { id: string };
  people: Member[];
  /** Who the last answer was about. */
  previousPersonId?: string;
  /** True for "And in May?", which names nobody and asks more about the last answer. */
  isAboutLastAnswer: boolean;
};

/** Everyone meant when the words name two people or more, such as "Appa and Paati". */
export function findSeveral<Member extends Person & { id: string }>(
  { person_words: words, people: labels }: Pick<Intent, "person_words" | "people">,
  people: Member[],
) {
  const picked = people.filter(({ id }) => labels.includes(getPersonLabel(people, id)));

  return words.length > 1 && picked.length === words.length ? picked : [];
}

/** Gives the one person meant, or null with the people to choose from. */
export function findPerson<Member extends Person & { id: string }>(
  asked: Asked,
  family: Family<Member>,
) {
  const matches = findMatches(asked, family);

  return {
    person: matches.length === 1 ? matches[0] : null,
    choices: matches.length > 1 ? matches : family.people,
  };
}

function findMatches<Member extends Person & { id: string }>(
  { named_by: namedBy, relation, people: labels, own_word: ownWord }: Asked,
  { speaker, people, previousPersonId, isAboutLastAnswer }: Family<Member>,
) {
  const picked = people.filter(({ id }) => labels.includes(getPersonLabel(people, id)));

  const called = findByOwnWord(ownWord, speaker, people);

  // "Amma" can be what someone calls a grandmother, and also what a mother is. Everyone it could
  // mean is kept, so the speaker is asked when there are two.
  if (called.length > 0) {
    return people.filter(
      (person) =>
        called.includes(person) ||
        (relation
          ? speaker.relations?.[person.name] === relation
          : picked.includes(person) && person.id !== speaker.id) ||
        (namedBy === "she_or_he" && person.id === previousPersonId),
    );
  }

  // The relation comes first: in our tests it was right even when Sarvam's own pick was wrong.
  if (relation) {
    const related = people.filter(({ name }) => speaker.relations?.[name] === relation);

    // Someone can be "Amma" to one person and "Paati" to another. So a pick counts only when we
    // don't know exactly what that person is to the speaker.
    if (related.length === 0) {
      return picked.filter(
        ({ id, name }) => id !== speaker.id && !isExact(speaker.relations?.[name]),
      );
    }

    return related;
  }

  if (namedBy === "speaker") {
    return people.filter(({ id }) => id === speaker.id);
  }

  if (namedBy === "she_or_he" || (namedBy === "nobody" && isAboutLastAnswer)) {
    return people.filter(({ id }) => id === previousPersonId);
  }

  return namedBy === "nobody" ? [] : picked;
}

/**
 * Who the speaker calls by this word. Sarvam sometimes copies it in the alphabet of the question,
 * "அம்மா" for "Amma". Then it could be anyone the speaker has a word for.
 */
function findByOwnWord<Member extends Person>(
  ownWord: string | null,
  speaker: Person,
  people: Member[],
) {
  if (ownWord === null) {
    return [];
  }

  const withOwnWord = people.filter(({ name }) => speaker.callsThem?.[name]);
  const exact = withOwnWord.filter(({ name }) => speaker.callsThem?.[name] === ownWord);

  return exact.length > 0 ? exact : withOwnWord;
}

/** False for "child" or nothing, which are used until someone says "son" or "daughter". */
function isExact(relation: string | undefined) {
  return RELATIONS.some((known) => known === relation);
}
