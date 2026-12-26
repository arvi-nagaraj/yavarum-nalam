// Finds who a question is about. Sarvam says what the words mean, such as "mother" or a name.
// Our code looks up who that is, because Sarvam sometimes picked the wrong person and was sure.

import { getPersonLabel } from "@/server/sarvam/request-intent";
import { RELATIONS } from "@/shared/relations";
import type { Person } from "@/server/db/types";
import type { Intent } from "@/server/sarvam/intent-form";

type Asked = Pick<Intent, "named_by" | "relation" | "people">;
type Family<Member> = {
  speaker: Person & { id: string };
  people: Member[];
  /** Who the last answer was about. */
  previousPersonId?: string;
  /** True for "And in May?", which names nobody and asks more about the last answer. */
  isAboutLastAnswer: boolean;
};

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
  { named_by: namedBy, relation, people: labels }: Asked,
  { speaker, people, previousPersonId, isAboutLastAnswer }: Family<Member>,
) {
  const picked = people.filter(({ id }) => labels.includes(getPersonLabel(people, id)));

  // The relation comes first: in our tests it was right even when Sarvam's own pick was wrong.
  if (relation) {
    const related = people.filter(({ name }) => speaker.relations?.[name] === relation);

    // Someone can be "Amma" to one person and "Paati" to another. So a pick counts only when we
    // don't know exactly what that person is to the speaker.
    return related.length > 0
      ? related
      : picked.filter(({ id, name }) => id !== speaker.id && !isExact(speaker.relations?.[name]));
  }

  if (namedBy === "speaker") {
    return people.filter(({ id }) => id === speaker.id);
  }

  if (namedBy === "she_or_he" || (namedBy === "nobody" && isAboutLastAnswer)) {
    return people.filter(({ id }) => id === previousPersonId);
  }

  return namedBy === "nobody" ? [] : picked;
}

/** False for "child" or nothing, which are used until someone says "son" or "daughter". */
function isExact(relation: string | undefined) {
  return RELATIONS.some((known) => known === relation);
}
