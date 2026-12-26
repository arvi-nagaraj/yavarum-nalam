// What the Health page and Ask both say about a saved test result, so they never disagree.
// It gives the value, its date and where it came from, and never says if a value is good.

import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { Reading } from "@/server/health/get-readings";
import type { TestResult } from "@/shared/schemas/ask";

const { health } = phrases;

export function describeReading(
  reading: Reading,
  before: Reading | undefined,
  today: string,
): TestResult {
  return {
    id: reading.id,
    name: getTestName(reading),
    value: formatValue(reading),
    source: [formatDate(reading.measured_on, today), reading.lab_name].filter(Boolean).join(", "),
    before: before
      ? health.before(formatValue(before), formatDate(before.measured_on, today))
      : null,
  };
}

export function getTestName({ kind, label }: Reading) {
  return kind === "lab" ? label : health.kinds[kind];
}

export function formatValue({ value_written: value, unit }: Reading) {
  return [value, unit].filter(Boolean).join(" ");
}
