// Turns a description of a family into a list to review. Nothing here is saved.

import { trackAiRun } from "@/server/ai-runs/track-ai-run";
import { requireFamily } from "@/server/family/get-family";
import { emptyNullWord, fillForm, parseReply } from "@/server/sarvam/fill-form";
import {
  FAMILY_MODEL,
  requestFamily,
  spokenFamilySchema,
  type SpokenPerson,
} from "@/server/sarvam/request-family";
import { LONGEST_NAME_LETTERS, MOST_NEW_PEOPLE, type FamilyDraft } from "@/shared/schemas/family";

export async function readSpokenFamily(text: string): Promise<FamilyDraft> {
  const { me, people } = await requireFamily();

  const form = await trackAiRun({ pipeline: "family", model: FAMILY_MODEL }, () =>
    fillForm(
      (problem) => requestFamily(text, me.name, problem),
      (reply) => parseReply(spokenFamilySchema, reply),
    ),
  );
  const knownNames = people.map((person) => person.name);

  return { people: checkSpokenPeople(text, form?.people ?? [], knownNames) };
}

/** Keeps only people who were really mentioned, once each. A person checks the names. */
export function checkSpokenPeople(text: string, people: SpokenPerson[], knownNames: string[]) {
  const usedNames = new Set(knownNames.map((name) => name.toLowerCase()));
  const draft: FamilyDraft["people"] = [];

  for (const { exactWords, name: givenName, relation } of people) {
    const name = emptyNullWord(givenName);
    const wasSaid = simplify(exactWords) !== "" && simplify(text).includes(simplify(exactWords));

    if (!wasSaid) {
      continue;
    }

    const checkedName = name?.trim() ?? "";

    if (usedNames.has(checkedName.toLowerCase())) {
      continue;
    }

    if (checkedName) {
      usedNames.add(checkedName.toLowerCase());
    }

    draft.push({ name: checkedName.slice(0, LONGEST_NAME_LETTERS), relation });
  }

  return draft.slice(0, MOST_NEW_PEOPLE);
}

function splitWords(text: string) {
  return text.normalize("NFC").match(/[\p{Letter}\p{Mark}\p{Number}]+/gu) ?? [];
}

/** Ignores capitals and punctuation, which Sarvam may tidy while copying. */
function simplify(text: string) {
  return splitWords(text).join(" ").toLowerCase();
}
