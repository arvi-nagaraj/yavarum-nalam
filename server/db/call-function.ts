// Calls a database function as the signed-in person. Its short error codes become our own errors.

import { ApiError, isApiErrorCode } from "@/server/api-error";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function callFunction(
  supabase: SupabaseClient,
  name: string,
  parameters: Record<string, unknown>,
): Promise<unknown> {
  const { data, error } = await supabase.rpc(name, parameters);

  if (error) {
    // The message may repeat a name or a phone number, so only its code is logged.
    console.warn(`database ${name} failed: ${error.code}`);
    throw new ApiError(isApiErrorCode(error.message) ? error.message : "server_error");
  }

  return data;
}
