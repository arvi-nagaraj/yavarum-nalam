"use server";
// Saves a paper after a person has checked it, or removes one.

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { callFunction } from "@/server/db/call-function";
import { findPaper } from "@/server/papers/get-papers";
import { removeFile } from "@/server/papers/paper-files";
import { removeTitle } from "@/shared/remove-title";
import { checkedPaperSchema, type CheckedPaper } from "@/shared/schemas/paper";

type SavePaperProblem = "already_saved" | "invalid_date" | "failed";

/** Saves everything or nothing. It gives back what went wrong, or opens the person's page. */
export async function savePaper(input: CheckedPaper): Promise<SavePaperProblem> {
  const paper = checkedPaperSchema.safeParse(input);

  if (!paper.success) {
    return "failed";
  }

  try {
    await saveChecked(paper.data);
  } catch (error) {
    const code = error instanceof ApiError ? error.code : "server_error";
    return code === "already_saved" || code === "invalid_date" ? code : "failed";
  }

  const page = paper.data.type === "prescription" ? "medicines" : "health";
  redirect(`/people/${paper.data.personId}/${page}?saved=yes`);
}

async function saveChecked(paper: CheckedPaper) {
  const supabase = await createServerSupabase();
  const sharedDetails = {
    record_id: paper.recordId,
    person_id: paper.personId,
    document_date: paper.date,
    patient_name: removeTitle(paper.patientName),
    allow_repeat: paper.allowRepeat,
  };

  if (paper.type === "lab_report") {
    await callFunction(supabase, "confirm_report", {
      ...sharedDetails,
      lab_name: paper.labName,
      results: paper.results.map(({ label, value, unit, kind }) => ({
        label,
        value_written: value,
        unit,
        kind,
      })),
    });
    return;
  }

  await callFunction(supabase, "confirm_prescription", {
    ...sharedDetails,
    doctor_id: paper.doctorId,
    new_doctor: paper.doctor,
    medicines: paper.medicines.map((medicine) => ({
      name: medicine.name,
      strength: medicine.strength,
      times: medicine.times,
      times_written: medicine.timesWritten,
      food: medicine.food || null,
      days: medicine.days ? Number(medicine.days) : null,
      purpose: medicine.purpose,
      used_on: medicine.usedOn,
    })),
  });
}

/** Removes the photo too. Gives false when it couldn't be removed. */
export async function removePaper(recordId: string) {
  const paper = await findPaper(recordId);

  if (!paper) {
    return false;
  }

  try {
    // The photo goes first, because its rule needs the record to still be there.
    await removeFile(paper);
    await callFunction(await createServerSupabase(), "remove_paper", { record_id: paper.id });
  } catch {
    return false;
  }

  redirect(`/people/${paper.person_id}/records`);
}
