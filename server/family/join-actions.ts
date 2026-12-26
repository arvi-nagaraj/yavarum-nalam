"use server";
// The two ways to join from an invite that don't go through Google. See also joinWithGoogle.

import { redirect } from "next/navigation";
import { signInWithoutAccount } from "@/server/access/sign-in-without-account";
import { acceptInvite, getJoinPath } from "@/server/family/accept-invite";
import { peekInvite } from "@/server/family/peek-invite";

export async function joinWithoutAccount(inviteToken: string) {
  // Checked before making a login, so an old link doesn't leave an unused login behind.
  if (!(await peekInvite(inviteToken))) {
    redirect(getJoinPath(inviteToken));
  }

  if (!(await signInWithoutAccount())) {
    redirect(getJoinPath(inviteToken, "failed"));
  }

  redirect(await acceptInvite(inviteToken));
}

/** For someone who is already signed in, but has no family. */
export async function joinWithThisLogin(inviteToken: string) {
  redirect(await acceptInvite(inviteToken));
}
