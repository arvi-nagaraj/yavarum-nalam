"use server";
// Gives a visitor their own copy of the made-up family. The database keeps it for a day.

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignInPath } from "@/server/access/get-sign-in-path";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { signInWithoutAccount } from "@/server/access/sign-in-without-account";
import { getFamily } from "@/server/family/get-family";
import { getRequestLanguage } from "@/server/language/request-language";

export async function startSampleFamily() {
  const user = await getSignedInUser();

  // Someone who already has a family, or an account to start one with, goes to their own.
  if (user && (!user.isAnonymous || (await getFamily()))) {
    redirect("/home");
  }

  if (!(await signInWithoutAccount())) {
    redirect(getSignInPath({ problem: "sign-in" }));
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("create_sample_family", {
    person_language: await getRequestLanguage(),
  });

  if (error) {
    console.warn(`database create_sample_family failed: ${error.code}`);
    redirect(getSignInPath({ problem: "sign-in" }));
  }

  redirect("/home");
}
