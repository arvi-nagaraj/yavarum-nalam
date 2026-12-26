// Makes a login with no Google account behind it. It lives in this browser only, so it can't be
// opened again after signing out.

import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignedInUser } from "@/server/access/get-signed-in-user";

/** False when Supabase refused. A second tap uses the login that the first one made. */
export async function signInWithoutAccount() {
  if (await getSignedInUser()) {
    return true;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInAnonymously();

  if (error) {
    console.warn(`anonymous sign-in failed: ${error.code}`);
  }

  return !error;
}
