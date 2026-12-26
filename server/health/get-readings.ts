// Reads one person's test results, with the one before each. It never says if a value is good.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { checkRead, getPapers } from "@/server/papers/get-papers";
import { READING_KINDS } from "@/shared/schemas/paper";

const readingsSchema = z.array(
  z.object({
    id: z.string(),
    record_id: z.string(),
    position: z.number(),
    kind: z.enum(READING_KINDS),
    label: z.string(),
    value_written: z.string(),
    unit: z.string().nullable(),
    measured_on: z.string(),
  }),
);

export type Reading = z.infer<typeof readingsSchema>[number];

export async function getReadings(personId: string) {
  const supabase = await createServerSupabase();
  const [{ data, error }, { saved }] = await Promise.all([
    supabase
      .from("readings")
      .select(Object.keys(readingsSchema.element.shape).join(","))
      .eq("person_id", personId),
    getPapers(personId),
  ]);
  const readings = readingsSchema.parse(checkRead(data, error));
  const findLab = (recordId: string) =>
    saved.find((paper) => paper.id === recordId)?.lab_name ?? null;

  return groupReadings(readings).map(([latest, before]) => ({
    latest,
    before: before ?? null,
    labName: findLab(latest.record_id),
  }));
}

/** One group for each test, newest first inside it. Tests we don't know are grouped by name. */
export function groupReadings(readings: Reading[]) {
  const newestFirst = readings.toSorted(
    (first, second) =>
      second.measured_on.localeCompare(first.measured_on) || first.position - second.position,
  );
  const groups = Object.groupBy(newestFirst, ({ kind, label }) =>
    kind === "lab" ? `lab ${label.toLowerCase()}` : kind,
  );

  return Object.values(groups).filter((group) => group !== undefined);
}
