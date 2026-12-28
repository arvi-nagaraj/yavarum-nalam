import { RELATIONS } from "@/shared/relations";
import type { Phrases } from "@/shared/phrases/phrases";

type NamedPerson = { name: string; fullName: string | null; relation: string | null };

/** Two grandmothers can both be "Paati". Then each also shows her full name, or her relation. */
export function nameApart(people: NamedPerson[], { relations }: Pick<Phrases, "relations">) {
  return people.map(({ name, fullName, relation }) => {
    const isShared = people.filter((person) => person.name === name).length > 1;
    const known = RELATIONS.find((one) => one === relation);
    const detail = fullName ?? (known && relations[known]);

    return isShared && detail ? `${name} (${detail})` : name;
  });
}
