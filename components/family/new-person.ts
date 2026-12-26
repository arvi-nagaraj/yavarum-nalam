import type { FamilyDraft, NewPeople } from "@/shared/schemas/family";
import type { Relation } from "@/shared/relations";

/** One person on the review list, before anything is saved. "" means not chosen yet. */
export type NewPerson = {
  id: string;
  name: string;
  relation: Relation | "someone_else" | "";
  fullName: string;
  phone: string;
};

export function createNewPerson({
  name,
  fullName,
  relation,
}: Partial<FamilyDraft["people"][number]> = {}) {
  return {
    id: crypto.randomUUID(),
    name: name ?? "",
    relation: relation ?? "",
    fullName: fullName ?? "",
    phone: "",
  } satisfies NewPerson;
}

/** Adds what was just said to the list, without repeating anyone or keeping empty cards. */
export function addToList(people: NewPerson[], draft: FamilyDraft["people"]) {
  const filled = people.filter((person) => person.name.trim() || person.relation);
  const isNew = (name: string) =>
    !filled.some((person) => name && person.name.trim().toLowerCase() === name.toLowerCase());

  return [...filled, ...draft.filter(({ name }) => isNew(name)).map(createNewPerson)];
}

export function prepareToSave(people: NewPerson[]): NewPeople["people"] {
  return people.map(({ name, relation, fullName, phone }) => ({
    name,
    relation: relation === "someone_else" || relation === "" ? null : relation,
    fullName,
    phone,
  }));
}
