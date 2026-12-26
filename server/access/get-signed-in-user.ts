// Finds who is signed in. The token's signature is checked, so a made-up cookie finds nobody.

import { connection } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";

const googleProfileSchema = z.object({ full_name: z.string() });

export async function getSignedInUser() {
  // Whether a token is still in date depends on the time now, so never work this out in advance.
  await connection();

  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();

  if (!data) {
    return null;
  }

  const profile = googleProfileSchema.safeParse(data.claims.user_metadata);

  return {
    id: data.claims.sub,
    name: profile.data?.full_name ?? null,
    // Someone who joined without Google can't get back in after signing out.
    isAnonymous: data.claims.is_anonymous === true,
  };
}
