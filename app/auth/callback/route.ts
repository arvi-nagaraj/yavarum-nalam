import { matchLanguageToPerson } from "@/server/language/save-language";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { INVITE_COOKIE } from "@/server/access/invite-cookie";
import { getSignInPath } from "@/server/access/get-sign-in-path";
import { findSafePath } from "@/server/access/page-access";
import { acceptInvite, getJoinPath } from "@/server/family/accept-invite";
import type { NextRequest } from "next/server";

/** Google sends people back here, with a code that works once. */
export async function GET({ nextUrl }: NextRequest) {
  const code = nextUrl.searchParams.get("code");
  const next = nextUrl.searchParams.get("next");
  // Keeps where they were going, for when they try again.
  const cookieStore = await cookies();
  const inviteToken = cookieStore.get(INVITE_COOKIE)?.value;
  const failedPath = inviteToken
    ? getJoinPath(inviteToken, "sign-in")
    : getSignInPath({ problem: "sign-in", next });

  // Cancelling at Google comes back without a code.
  if (!code) {
    redirect(failedPath);
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    redirect(failedPath);
  }

  if (inviteToken) {
    cookieStore.delete(INVITE_COOKIE);
    redirect(await acceptInvite(inviteToken));
  }

  await matchLanguageToPerson();
  redirect(findSafePath(next));
}
