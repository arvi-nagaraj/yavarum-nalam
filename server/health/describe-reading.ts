// What the Health page and Ask both say about a saved test result, so they never disagree.
// It gives the value, its date and where it came from, and never says if a value is good.

import { formatDate } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";
import type { Reading } from "@/server/health/get-readings";
import type { TestResult } from "@/shared/schemas/ask";

export function describeReading(
  reading: Reading,
  before: Reading | undefined,
  today: string,
  phrases: Phrases,
): TestResult {
  const { health, language } = phrases;

  return {
    id: reading.id,
    name: getTestName(reading, phrases),
    value: formatValue(reading),
    source: [formatDate(reading.measured_on, today, language), reading.lab_name]
      .filter(Boolean)
      .join(", "),
    before: before
      ? fill(health.before, {
          value: formatValue(before),
          date: formatDate(before.measured_on, today, language),
        })
      : null,
  };
}

export function getTestName({ kind, label }: Pick<Reading, "kind" | "label">, { health }: Phrases) {
  return kind === "lab" ? label : health.kinds[kind];
}

export function formatValue({
  value_written: value,
  unit,
}: Pick<Reading, "value_written" | "unit">) {
  return [value, unit].filter(Boolean).join(" ");
}
