// Turns the made-up family in family.json into the rows the database would give.

import family from "@/server/sample-family/family.json";
import type { Family } from "@/server/family/get-family";
import type { Reading } from "@/server/health/get-readings";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

const { currentMedicines, readings } = family.records;

export function createFamily(speakerName = "Priya", people = family.people): Family {
  const speaker = people.find(({ name }) => name === speakerName) ?? people[0];
  const callsThem: Record<string, string | undefined> = { ...speaker.callsThem };
  const relations: Record<string, string | undefined> = { ...speaker.relations };
  const members = people.map((person, index) => ({
    id: `person-${index}-${person.name}`,
    name: callsThem[person.name] ?? person.name,
    familyName: person.name,
    relation: relations[person.name] ?? null,
    state: person.state ?? null,
    fullName: person.fullName,
    isAdmin: person.role === "admin",
    isMe: person === speaker,
    hasJoined: true,
    hasLiveInvite: false,
  }));

  return { people: members, me: members[people.indexOf(speaker)], isSample: false };
}

export function createMedicines(personId: string): PersonMedicine[] {
  return personId.endsWith("Paati")
    ? currentMedicines.map((medicine, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        person_id: personId,
        record_id: "paper",
        name: medicine.name,
        name_key: medicine.name.toLowerCase(),
        strength: medicine.strength,
        times: medicine.times as PersonMedicine["times"],
        times_written: medicine.timesWritten,
        food: medicine.food as PersonMedicine["food"],
        days: null,
        ends_on: null,
        purpose: medicine.purpose,
        used_on: null,
        position: index,
        is_on_latest: medicine.onLatestPrescription,
        document_date: medicine.prescriptionDate,
        doctor_name: medicine.doctor,
      }))
    : [];
}

/** One group for each test, newest first, as the app reads them. */
export function createReadings(personId: string): Reading[][] {
  if (!personId.endsWith("Paati")) {
    return [];
  }

  const sugar = readings.filter(({ kind }) => kind.startsWith("sugar"));
  const rows = sugar.map((reading, index) => ({
    id: `00000000-0000-4000-9000-00000000000${index}`,
    person_id: personId,
    record_id: "record",
    position: index,
    kind: reading.kind as Reading["kind"],
    label: reading.kind,
    value_written: String(reading.value),
    unit: reading.unit,
    measured_on: reading.date,
    lab_name: reading.source,
  }));

  return Object.values(Object.groupBy(rows, ({ kind }) => kind)).flatMap((group) =>
    group ? [group] : [],
  );
}
