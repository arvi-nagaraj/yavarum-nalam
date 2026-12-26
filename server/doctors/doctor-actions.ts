"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { callFunction } from "@/server/db/call-function";
import { findPhoneNumber } from "@/server/doctors/find-phone-number";

const doctorPhoneSchema = z.object({
  doctorId: z.uuid(),
  phone: z.string().trim().min(1).max(60),
});

export type DoctorPhoneProblem = "invalid_phone" | "failed";

/** Gives back what went wrong, or null after showing the page again with the number. */
export async function saveDoctorPhone(
  doctorId: string,
  phone: string,
): Promise<DoctorPhoneProblem | null> {
  const input = doctorPhoneSchema.safeParse({ doctorId, phone });

  if (!input.success || !findPhoneNumber(input.data.phone)) {
    return "invalid_phone";
  }

  try {
    await callFunction(await createServerSupabase(), "save_doctor_phone", {
      doctor_id: input.data.doctorId,
      phone: input.data.phone,
    });
  } catch {
    return "failed";
  }

  refresh();
  return null;
}
