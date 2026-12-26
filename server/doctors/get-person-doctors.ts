// Reads the doctors on one person's saved prescriptions. The most recently seen comes first.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { checkRead, getPapers } from "@/server/papers/get-papers";

const doctorsSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    specialty: z.string().nullable(),
    hospital: z.string().nullable(),
    address: z.string().nullable(),
    phone: z.string().nullable(),
  }),
);

export type Doctor = z.infer<typeof doctorsSchema>[number];

export async function getPersonDoctors(personId: string) {
  const supabase = await createServerSupabase();
  const [{ saved }, { data, error }] = await Promise.all([
    getPapers(personId),
    supabase.from("doctors").select(Object.keys(doctorsSchema.element.shape).join(",")),
  ]);
  const doctors = doctorsSchema.parse(checkRead(data, error));
  // Doctors belong to the family, so a person's own are found through their papers.
  const doctorIds = new Set(saved.map((paper) => paper.doctor_id));

  return [...doctorIds].flatMap((doctorId) => doctors.find(({ id }) => id === doctorId) ?? []);
}
