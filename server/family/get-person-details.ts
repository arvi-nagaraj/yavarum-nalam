// Reads the details a family wrote about one person. Only their own page uses this, so the details
// never reach Sarvam.

import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { personDetailsSchema } from "@/shared/schemas/person-details";

export async function getPersonDetails(personId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("people")
    .select("full_name,birth_year,sex,blood_group,allergies,conditions")
    .eq("id", personId)
    .limit(1);

  if (error || data.length === 0) {
    console.warn("person details could not be read");
    throw new ApiError("server_error");
  }

  return personDetailsSchema.parse(data[0]);
}
