// Lists every field of a paper that was hard to read, so the check screen can mark each one.

import { isHardToRead, needsCheck } from "@/server/papers/needs-check";
import type { PaperReply } from "@/server/sarvam/paper-fields";

/** Fields are named by their place in Sarvam's reply, such as "medicines.0.strength". */
export function findUnclearFields({ result, annotations }: PaperReply) {
  const { date, patient_name, next_visit, doctor, medicines, results } = result;

  const isUnclear = (field: string, value: string | null | undefined) =>
    Boolean(value) && isHardToRead(readConfidence(annotations, field));
  const listUnclear = (path: string, fields: Record<string, string | null | undefined>) =>
    Object.entries(fields)
      .map(([key, value]) => ({ field: path + key, value }))
      .filter(({ field, value }) => isUnclear(field, value))
      .map(({ field }) => field);

  const unclearMedicines = (medicines ?? []).flatMap((medicine, row) => {
    const path = `medicines.${row}.`;
    const { name, strength, ...otherFields } = medicine;
    // Every medicine has these two, so an empty one was on the paper but couldn't be read.
    const unclearNames = Object.entries({ name, strength })
      .filter(([key, value]) => needsCheck(value, readConfidence(annotations, path + key)))
      .map(([key]) => path + key);

    return [...unclearNames, ...listUnclear(path, otherFields)];
  });

  return [
    ...listUnclear("", { date, patient_name, next_visit }),
    ...listUnclear("doctor.", doctor ?? {}),
    ...unclearMedicines,
    ...(results ?? []).flatMap((labResult, row) => listUnclear(`results.${row}.`, labResult)),
  ];
}

/** Sarvam's confidence has the same shape as its result. A missing one counts as unsure. */
export function readConfidence(annotations: unknown, field: string) {
  const annotation = field.split(".").reduce<unknown>((current, key) => {
    return typeof current === "object" && current !== null ? Reflect.get(current, key) : undefined;
  }, annotations);
  const isFound = typeof annotation === "object" && annotation !== null;

  return isFound ? Number(Reflect.get(annotation, "confidence") ?? 0) : 0;
}
