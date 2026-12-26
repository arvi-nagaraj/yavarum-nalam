// Compares what Sarvam read from one paper with the correct answer, field by field.

import { buildPaperDraft } from "@/server/papers/build-paper-draft";
import { readConfidence } from "@/server/papers/find-unclear-fields";
import { needsCheck } from "@/server/papers/needs-check";
import { paperReplySchema } from "@/server/sarvam/paper-fields";
import { today } from "@/tests/ai/test-family";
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
  const paperReply = paperReplySchema.parse(reply);
  const { result, annotations } = paperReply;
  // Two papers come later in the story than its "today", so their own date counts as today.
  const paperDay = expected.date && expected.date > today ? expected.date : today;
  const draft = buildPaperDraft(paperReply, paperDay);
  const fields: FieldScore[] = [];

  function compare(
    field: string,
    correct: Value,
    read: string | null | undefined,
    understood: Value,
  ) {
    const confidence = readConfidence(annotations, field);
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
    compare("date", expected.date, result.date, draft.date);
    compare(
      "doctor.name",
      expected.doctor?.name ?? expected.askedForBy,
      doctor?.name,
      doctor?.name,
    );
    compare("next_visit", expected.nextVisit, result.next_visit, draft.nextVisit);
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
    // The answer file keeps "both eyes" inside the times, so the two fields are joined to compare.
    const timesAndPlace = [read?.times, read?.where].filter(Boolean).join(", ");
    compare(`medicines.${row}.times`, correct?.timesWritten, read?.times, timesAndPlace);
    compare(`medicines.${row}.food`, food, read?.food, read?.food);
    compare(
      `medicines.${row}.days`,
      correct?.daysWritten,
      read?.days,
      read?.days?.replace(/^for /i, ""),
    );
    compare(
      `medicines.${row}.purpose`,
      correct?.purpose,
      read?.purpose,
      draft.medicines[row]?.purpose,
    );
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

  return { fields, draft };
}

/** The README ignores capitals and spaces when comparing. */
function tidy(value: Value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/\s/g, "");
}
