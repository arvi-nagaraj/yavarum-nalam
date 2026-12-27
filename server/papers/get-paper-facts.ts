// Reads the medicines and test results that a person confirmed from one document.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { checkRead } from "@/server/papers/get-papers";
import { READING_KINDS, TIMES_OF_DAY } from "@/shared/schemas/paper";

const medicinesSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    strength: z.string().nullable(),
    times: z.array(z.enum(TIMES_OF_DAY)),
    times_written: z.string().nullable(),
    food: z.string().nullable(),
    days: z.number().nullable(),
    purpose: z.string().nullable(),
    used_on: z.string().nullable(),
  }),
);

const readingsSchema = z.array(
  z.object({
    id: z.string(),
    kind: z.enum(READING_KINDS),
    label: z.string(),
    value_written: z.string(),
    unit: z.string().nullable(),
  }),
);

/** In the order they have on the document. */
export async function getPaperFacts(recordId: string) {
  const supabase = await createServerSupabase();
  const readRows = (table: "medicines" | "readings", fields: object) =>
    supabase
      .from(table)
      .select(Object.keys(fields).join(","))
      .eq("record_id", recordId)
      .order("position");
  const [medicines, readings] = await Promise.all([
    readRows("medicines", medicinesSchema.element.shape),
    readRows("readings", readingsSchema.element.shape),
  ]);

  return {
    medicines: medicinesSchema.parse(checkRead(medicines.data, medicines.error)),
    readings: readingsSchema.parse(checkRead(readings.data, readings.error)),
  };
}
