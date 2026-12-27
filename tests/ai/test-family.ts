// The made-up family, as the AI tests use it.

import family from "@/server/sample-family/family.json";
import type { Person } from "@/server/db/types";

// Each name also stands for the ID that the database would give.
export const people = family.people.map((person): Person & { id: string } => ({
  ...person,
  id: person.name,
}));
export const { today } = family;
export const medicineNames = family.records.currentMedicines.map((medicine) => medicine.name);

export function findPerson(name: string) {
  const person = people.find((candidate) => candidate.name === name);

  if (!person) {
    throw new Error(`Nobody in the test family is called ${name}`);
  }

  return person;
}
