// Compares what Sarvam read from one paper with the correct answer, field by field.

import { countDays } from "@/server/papers/count-days";
import { needsCheck } from "@/server/papers/needs-check";
import { readWrittenDate } from "@/server/papers/read-written-date";
import { paperReplySchema } from "@/server/sarvam/paper-fields";
import papers from "@/tests/data/papers.json";

type Expected = (typeof papers)[number]["expected"];
type Value = string | number | null | undefined;

export type FieldScore = {
  field: string;
  correct: Value;
  read: Value;
  confidence: number;
  isRight: boolean;
  isMarked: boolean;
};

export function scorePaper(expected: Expected, reply: unknown) {
  const { result, annotations } = paperReplySchema.parse(reply);
  const fields: FieldScore[] = [];

  function compare(
    field: string,
    correct: Value,
    read: string | null | undefined,
    understood: Value,
  ) {
    const confidence = Number(readPath(annotations, `${field}.confidence`) ?? 0);
    const isRight = tidy(correct) === tidy(understood);

    fields.push({
      field,
      correct,
      read,
      confidence,
      isRight,
      isMarked: needsCheck(read, confidence),
    });
  }

  compare("paper_type", expected.paperType, result.paper_type, result.paper_type);

  // The answer file says only that the bill is "other", so its remaining fields have no score.
  if (expected.paperType !== "other") {
    const doctor = result.doctor;
    compare("patient_name", expected.patientName, result.patient_name, result.patient_name);
    compare("date", expected.date, result.date, readWrittenDate(result.date));
    compare(
      "doctor.name",
      expected.doctor?.name ?? expected.askedForBy,
      doctor?.name,
      doctor?.name,
    );
    compare(
      "next_visit",
      expected.nextVisit,
      result.next_visit,
      readWrittenDate(result.next_visit),
    );
  }

  if (expected.doctor) {
    for (const key of ["specialty", "hospital", "address", "phone"] as const) {
      compare(`doctor.${key}`, expected.doctor[key], result.doctor?.[key], result.doctor?.[key]);
    }
  }

  const medicines = result.medicines ?? [];
  const correctMedicines = expected.medicines ?? [];

  // The longer list decides, so a missing row and an invented row both count as wrong.
  for (let row = 0; row < Math.max(medicines.length, correctMedicines.length); row += 1) {
    const read = medicines[row];
    const correct = correctMedicines[row];
    const food = correct?.food && `${correct.food} food`;
    compare(`medicines.${row}.name`, correct?.name, read?.name, read?.name);
    compare(`medicines.${row}.strength`, correct?.strength, read?.strength, read?.strength);
    compare(`medicines.${row}.times`, correct?.timesWritten, read?.times, read?.times);
    compare(`medicines.${row}.food`, food, read?.food, read?.food);
    compare(`medicines.${row}.days`, correct?.days, read?.days, countDays(read?.days));
    compare(`medicines.${row}.purpose`, correct?.purpose, read?.purpose, read?.purpose);
  }

  const results = result.results ?? [];
  const correctResults = expected.results ?? [];

  for (let row = 0; row < Math.max(results.length, correctResults.length); row += 1) {
    const read = results[row];
    const correct = correctResults[row];
    compare(`results.${row}.test`, correct?.test, read?.test, read?.test);
    compare(`results.${row}.value`, correct?.value, read?.value, read?.value);
    compare(`results.${row}.unit`, correct?.unit, read?.unit, read?.unit);
  }

  return fields;
}

function readPath(value: unknown, path: string) {
  return path.split(".").reduce<unknown>((current, key) => {
    return typeof current === "object" && current !== null ? Reflect.get(current, key) : undefined;
  }, value);
}

/** The README ignores capitals and spaces when comparing. */
function tidy(value: Value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\s/g, "");
}
