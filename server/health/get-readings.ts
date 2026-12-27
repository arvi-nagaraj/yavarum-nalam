// Reads the test results of one person or the whole family. It never says if a value is good.

import { cache } from "react";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { checkRead, getPapers } from "@/server/papers/get-papers";
import { READING_KINDS } from "@/shared/schemas/paper";

const readingsSchema = z.array(
  z.object({
    id: z.string(),
    person_id: z.string(),
    record_id: z.string(),
    position: z.number(),
    kind: z.enum(READING_KINDS),
    label: z.string(),
    value_written: z.string(),
    unit: z.string().nullable(),
    measured_on: z.string(),
  }),
);

export type Reading = z.infer<typeof readingsSchema>[number] & { lab_name: string | null };

/** One person's, with one group for each test, newest first inside it. */
export async function getReadings(personId: string) {
  return groupReadings(await getReadingRows(personId));
}

/** One person's, or the whole family's in one go. Never group two people's results together. */
export async function getReadingRows(personId?: string): Promise<Reading[]> {
  return readRows(personId ?? null);
}

/** Read once for each page, however many parts of it need them. */
const readRows = cache(async (personId: string | null) => {
  const supabase = await createServerSupabase();
  const query = supabase
    .from("readings")
    .select(Object.keys(readingsSchema.element.shape).join(","))
    // Supabase gives 1,000 rows at most, so a very long history loses its oldest, not its newest.
    .order("measured_on", { ascending: false });
  const [{ data, error }, { saved }] = await Promise.all([
    personId ? query.eq("person_id", personId) : query,
    getPapers(personId ?? undefined),
  ]);
  const readings = readingsSchema.parse(checkRead(data, error));

  return readings.map((reading) => ({
    ...reading,
    lab_name: saved.find((paper) => paper.id === reading.record_id)?.lab_name ?? null,
  }));
});

/** Tests we don't know are grouped by the name on the paper. */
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
