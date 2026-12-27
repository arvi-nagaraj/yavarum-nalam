// Reads what one person or the whole family takes: the newest row for each medicine from each doctor.
// One whose days are over stays in the list, because only a doctor can say it has finished.

import { cache } from "react";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { checkRead } from "@/server/papers/get-papers";
import { TIMES_OF_DAY } from "@/shared/schemas/paper";

const medicinesSchema = z.array(
  z.object({
    id: z.string(),
    person_id: z.string(),
    record_id: z.string(),
    position: z.number(),
    name: z.string(),
    name_key: z.string(),
    strength: z.string().nullable(),
    times: z.array(z.enum(TIMES_OF_DAY)),
    times_written: z.string().nullable(),
    food: z.string().nullable(),
    days: z.number().nullable(),
    ends_on: z.string().nullable(),
    purpose: z.string().nullable(),
    used_on: z.string().nullable(),
    document_date: z.string(),
    doctor_name: z.string().nullable(),
    is_on_latest: z.boolean(),
  }),
);

export type PersonMedicine = z.infer<typeof medicinesSchema>[number];

/** One person's, or the whole family's in one go. */
export async function getMedicines(personId?: string) {
  return readMedicines(personId ?? null);
}

/** Read once for each page, however many parts of it need them. */
const readMedicines = cache(async (personId: string | null) => {
  const supabase = await createServerSupabase();
  const query = supabase
    .from("newest_medicines")
    .select(Object.keys(medicinesSchema.element.shape).join(","));
  const { data, error } = await (personId ? query.eq("person_id", personId) : query);
  const medicines = medicinesSchema.parse(checkRead(data, error));

  // The newest paper first, each in the doctor's own order, and those left out of it at the end.
  medicines.sort(
    (first, second) =>
      Number(second.is_on_latest) - Number(first.is_on_latest) ||
      second.document_date.localeCompare(first.document_date) ||
      first.position - second.position,
  );

  return medicines;
});
