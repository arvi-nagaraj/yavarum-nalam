"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { callFunction } from "@/server/db/call-function";
import { getToday } from "@/shared/format-date";
import { personDetailsSchema, type PersonDetails } from "@/shared/schemas/person-details";

export type PersonDetailsProblem = "invalid_year" | "failed";

/** Gives back what went wrong, or null once it is saved. */
export async function savePersonDetails(
  personId: string,
  details: PersonDetails,
): Promise<PersonDetailsProblem | null> {
  const id = z.uuid().safeParse(personId);
  const input = personDetailsSchema.safeParse(details);

  if (!id.success || !input.success) {
    const isYear = input.error?.issues.some(({ path }) => path[0] === "birth_year");
    return isYear ? "invalid_year" : "failed";
  }

  if ((input.data.birth_year ?? 0) > Number(getToday().slice(0, 4))) {
    return "invalid_year";
  }

  try {
    await callFunction(await createServerSupabase(), "save_person_details", {
      person_id: id.data,
      ...input.data,
    });
  } catch {
    return "failed";
  }

  refresh();
  return null;
}
