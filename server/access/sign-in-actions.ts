"use server";
// Starts and ends a session. Google sign-in finishes in app/auth/callback.

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getWelcomePath } from "@/server/access/get-welcome-path";
import { INVITE_COOKIE } from "@/server/access/invite-cookie";
import { LANGUAGE_COOKIE } from "@/server/access/language-cookie";
import { isProduction } from "@/server/config";
import { languageSchema } from "@/shared/languages";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;
const TEN_MINUTES_SECONDS = 10 * 60;

export async function startGoogleSignIn(form: FormData) {
  const language = languageSchema.safeParse(form.get("language"));

  // Saved before leaving for Google, so the choice is still there if they cancel.
  if (language.success) {
    (await cookies()).set(LANGUAGE_COOKIE, language.data, {
      httpOnly: true,
      secure: isProduction(),
      sameSite: "lax",
      maxAge: ONE_YEAR_SECONDS,
    });
  }

  // Someone who starts here is not answering an older invite.
  (await cookies()).delete(INVITE_COOKIE);

  await openGoogle(form.get("next"));
}

/** Leaves for Google. "next" is where to go afterwards, once the callback has checked it. */
export async function joinWithGoogle(inviteToken: string) {
  (await cookies()).set(INVITE_COOKIE, inviteToken, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    maxAge: TEN_MINUTES_SECONDS,
  });

  await openGoogle(null);
}

async function openGoogle(next: FormDataEntryValue | null) {
  // Next.js has already checked that this matches our own address.
  const ourSite = (await headers()).get("origin");

  if (!ourSite) {
    redirect(getWelcomePath({ problem: "sign-in" }));
  }

  const callback = new URL("/auth/callback", ourSite);
  // The callback decides whether this address is safe.
  if (typeof next === "string" && next !== "") {
    callback.searchParams.set("next", next);
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.href },
  });

  redirect(error ? getWelcomePath({ problem: "sign-in" }) : data.url);
}

export async function signOut() {
  const supabase = await createServerSupabase();
  // "local" leaves the person signed in on their other phones and laptops.
  await supabase.auth.signOut({ scope: "local" });

  // If Supabase could not be reached, its cookies would stay on a shared phone.
  const cookieStore = await cookies();
  cookieStore
    .getAll()
    .filter(({ name }) => name.startsWith("sb-"))
    .forEach(({ name }) => cookieStore.delete(name));

  redirect("/");
}
