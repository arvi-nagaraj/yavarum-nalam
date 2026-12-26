"use server";
// Starts and ends a session. Google sign-in finishes in app/auth/callback.

import { changeLanguage } from "@/server/language/language-actions";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignInPath } from "@/server/access/get-sign-in-path";
import { INVITE_COOKIE } from "@/server/access/invite-cookie";
import { signInWithoutAccount } from "@/server/access/sign-in-without-account";
import { isDemoSignIn, isProduction } from "@/server/config";

const TEN_MINUTES_SECONDS = 10 * 60;

export async function startGoogleSignIn(form: FormData) {
  // Someone who starts here is not answering an older invite.
  (await cookies()).delete(INVITE_COOKIE);
  await changeLanguage(String(form.get("language")));

  await openGoogle(form.get("next"));
}

/** For the demo: a new login at once, with nothing to fill in. */
export async function startDemo(form: FormData) {
  await changeLanguage(String(form.get("language")));

  if (!isDemoSignIn() || !(await signInWithoutAccount())) {
    redirect(getSignInPath({ problem: "sign-in" }));
  }

  redirect("/setup");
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

  if (!ourSite || isDemoSignIn()) {
    redirect(getSignInPath({ problem: "sign-in" }));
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

  redirect(error ? getSignInPath({ problem: "sign-in" }) : data.url);
}

/** The button then loads a fresh page. See components/access/sign-out-button.tsx. */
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
}
