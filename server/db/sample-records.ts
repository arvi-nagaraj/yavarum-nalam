// Made-up records that stand in for the database. Real queries will keep these function names.

import family from "@/tests/data/family.json";

export type Person = {
  name: string;
  fullName: string;
  role: string;
  state?: string;
  callsThem?: Record<string, string | undefined>;
};

type SampleMedicine = (typeof family.records.currentMedicines)[number];

export type Medicine = Omit<SampleMedicine, "times"> & {
  times: ("morning" | "noon" | "evening" | "night" | "as_needed")[];
};

const people: Person[] = family.people;
// A JSON file can only say "a list of text", so the allowed times are stated here.
const currentMedicines = family.records.currentMedicines as Medicine[];

export async function getFamilyPeople() {
  return people;
}

/** Until there is sign-in, the family's admin is the one asking. */
export async function getCurrentPerson() {
  const admin = people.find((person) => person.role === "admin");

  if (!admin) {
    throw new Error("The sample family has no admin");
  }

  return admin;
}

export async function getCurrentMedicines(person: Person): Promise<Medicine[]> {
  return person.name === family.records.person ? currentMedicines : [];
}
