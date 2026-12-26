// Turns a description of a family into a list to review. Nothing here is saved.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { requireFamily } from "@/server/family/get-family";
import { emptyNullWord, fillForm, parseReply } from "@/server/sarvam/fill-form";
import {
  FAMILY_MODEL,
  requestFamily,
  spokenFamilySchema,
  type SpokenPerson,
  type SpokenPhrase,
} from "@/server/sarvam/request-family";
import { RELATIONS } from "@/shared/relations";
import {
  LONGEST_FULL_NAME_LETTERS,
  LONGEST_NAME_LETTERS,
  MOST_NEW_PEOPLE,
  type FamilyDraft,
} from "@/shared/schemas/family";

export async function readSpokenFamily(text: string): Promise<FamilyDraft> {
  const { me, people } = await requireFamily();

  const form = await trackAiRun({ pipeline: "family", model: FAMILY_MODEL }, () =>
    fillForm(
      (problem) => requestFamily(text, me.name, problem),
      (reply) => parseReply(spokenFamilySchema, reply),
    ),
  );
  const knownNames = people.map((person) => person.name);

  return { people: checkSpokenPeople(text, form?.phrases ?? [], knownNames) };
}

/** Keeps only people who were really mentioned, once each. A person checks the names. */
export function checkSpokenPeople(text: string, phrases: SpokenPhrase[], knownNames: string[]) {
  const usedNames = new Set(knownNames.map((name) => name.toLowerCase()));
  const draft: FamilyDraft["people"] = [];

  for (const phrase of phrases) {
    if (!wasSaid(text, phrase.exactWords)) {
      continue;
    }

    for (const person of phrase.people) {
      const { name, fullName } = chooseNames(person);

      if (usedNames.has(name.toLowerCase())) {
        continue;
      }

      if (name) {
        usedNames.add(name.toLowerCase());
      }

      draft.push({
        name: name.slice(0, LONGEST_NAME_LETTERS),
        fullName: fullName.slice(0, LONGEST_FULL_NAME_LETTERS),
        relation: person.relation,
      });
    }
  }

  return draft.slice(0, MOST_NEW_PEOPLE);
}

/** "Appa, his name is Mohan" is one person: Appa on screen, and Mohan on prescriptions. */
function chooseNames({ homeWord, ownName }: SpokenPerson) {
  const home = tidyName(homeWord);
  const own = tidyName(ownName);

  // Sarvam sometimes gives "Wife" as the word used at home. That is a relation, not a name.
  if (home === "" || isRelation(home)) {
    return { name: own, fullName: "" };
  }

  return { name: home, fullName: own === home ? "" : own };
}

function tidyName(name: string | null) {
  return emptyNullWord(name)?.trim() ?? "";
}

function isRelation(word: string) {
  return RELATIONS.some((relation) => relation === word.toLowerCase());
}

function splitWords(text: string) {
  return text.normalize("NFC").match(/[\p{Letter}\p{Mark}\p{Number}]+/gu) ?? [];
}

/** Most words are enough: Sarvam can miscopy a letter, and that must not lose a whole family. */
function wasSaid(text: string, exactWords: string) {
  const saidWords = new Set(splitWords(text.toLowerCase()));
  const copiedWords = splitWords(exactWords.toLowerCase());
  const foundWords = copiedWords.filter((word) => saidWords.has(word));

  return foundWords.length > copiedWords.length / 2;
}
