// Made-up records that stand in for the database until it is built. Never shown on the live app.

import { ApiError } from "@/server/api-error";
import { isProduction } from "@/server/config";
import family from "@/server/sample-family/family.json";
import type { Medicine, Person } from "@/server/db/types";

export async function getFamilyPeople(): Promise<Person[]> {
  refuseInProduction();

  return family.people;
}

/** Until families are stored, the sample family's admin is the one asking. */
export async function getCurrentPerson() {
  const admin = (await getFamilyPeople()).find((person) => person.role === "admin");

  if (!admin) {
    throw new Error("The sample family has no admin");
  }

  return admin;
}

export async function getCurrentMedicines(person: Person) {
  refuseInProduction();

  // A JSON file can only say "a list of text", so the allowed times are stated here.
  const currentMedicines = family.records.currentMedicines as Medicine[];

  return person.name === family.records.person ? currentMedicines : [];
}

/** A real family must never be shown made-up medicines, whichever route or job asks. */
function refuseInProduction() {
  if (isProduction()) {
    throw new ApiError("not_available");
  }
}
