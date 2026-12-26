// The made-up family, as the AI tests use it.

import family from "@/server/sample-family/family.json";
import type { SavedItem } from "@/server/ask/get-saved-items";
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

function createItem(kind: SavedItem["kind"], label: string, personId: string) {
  return (name: string, purpose: string | null = null): SavedItem => ({
    label,
    kind,
    personId,
    name,
    purpose,
    rowIds: [label],
  });
}

/** More than family.json holds, so that there is something to choose between. */
export const savedItems: SavedItem[] = [
  createItem("medicine", "M1", "Paati")("Amlodipine", "BP"),
  createItem("medicine", "M2", "Paati")("Paracetamol", "knee pain"),
  createItem("medicine", "M3", "Paati")("Atorvastatin"),
  createItem("medicine", "M4", "Appa")("Metformin", "sugar"),
  createItem("medicine", "M5", "Appa")("Calcium Carbonate + Vitamin D3"),
  createItem("test", "T1", "Paati")("Fasting sugar"),
  createItem("test", "T2", "Paati")("Sugar after food"),
  createItem("test", "T3", "Paati")("TSH"),
  createItem("test", "T4", "Paati")("Haemoglobin"),
  createItem("test", "T5", "Appa")("HbA1c"),
  createItem("test", "T6", "Appa")("Serum Creatinine"),
  createItem("test", "T7", "Appa")("Total Cholesterol"),
];
