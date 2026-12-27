// Lists what the family has saved, by name, so Sarvam can say which ones a question means.
// Doses, values, dates and doctors stay out of the list: they are never sent with a question.

import { phrases } from "@/shared/phrases/en";
import { getReadingRows, groupReadings, type Reading } from "@/server/health/get-readings";
import { getTestName } from "@/server/health/describe-reading";
import { getMedicines, type PersonMedicine } from "@/server/medicines/get-medicines";

export type PersonRecords<Member> = {
  person: Member;
  medicines: PersonMedicine[];
  /** One group for each test, newest first. */
  tests: Reading[][];
};

export type SavedItem = {
  /** A short label such as "M1", because Sarvam copies it more safely than a long ID. */
  label: string;
  kind: "medicine" | "test";
  personId: string;
  name: string;
  purpose: string | null;
  /** The rows it stands for. The same medicine from two doctors is one item with two rows. */
  rowIds: string[];
};

export async function getRecords<Member extends { id: string }>(
  people: Member[],
): Promise<PersonRecords<Member>[]> {
  // The whole family at once, because asking for each person made Home wait for 12 more reads.
  const [medicines, readings] = await Promise.all([getMedicines(), getReadingRows()]);

  return people.map((person) => ({
    person,
    medicines: medicines.filter((medicine) => medicine.person_id === person.id),
    tests: groupReadings(readings.filter((reading) => reading.person_id === person.id)),
  }));
}

export function listSavedItems(records: PersonRecords<{ id: string }>[]): SavedItem[] {
  const medicines = records.flatMap(({ person, medicines: all }) =>
    Object.values(Object.groupBy(all, (medicine) => medicine.name_key)).flatMap((same) =>
      same ? { personId: person.id, rows: same } : [],
    ),
  );
  const tests = records.flatMap(({ person, tests: all }) =>
    all.map((group) => ({ personId: person.id, rows: group })),
  );

  return [
    ...medicines.map(({ personId, rows }, index) => ({
      label: `M${index + 1}`,
      kind: "medicine" as const,
      personId,
      name: rows[0].name,
      purpose: rows.find(({ purpose }) => purpose)?.purpose ?? null,
      rowIds: rows.map(({ id }) => id),
    })),
    ...tests.map(({ personId, rows }, index) => ({
      label: `T${index + 1}`,
      kind: "test" as const,
      personId,
      name: getTestName(rows[0], phrases),
      purpose: null,
      rowIds: rows.map(({ id }) => id),
    })),
  ];
}
