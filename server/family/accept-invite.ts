// Connects the signed-in login to the person an invite is for.

import { matchLanguageToPerson } from "@/server/language/save-language";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { callFunction } from "@/server/db/call-function";

type JoinProblem = "sign-in" | "failed";

/** Gives the page to open next. A used or old link needs no reason, as the page finds that itself. */
export async function acceptInvite(inviteToken: string) {
  const supabase = await createServerSupabase();

  try {
    await callFunction(supabase, "accept_invite", { invite_token: inviteToken });
    await matchLanguageToPerson();

    return "/family";
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }

    return getJoinPath(inviteToken, "failed");
  }
}

export function getJoinPath(inviteToken: string, problem?: JoinProblem) {
  const page = `/join/${encodeURIComponent(inviteToken)}`;

  return problem ? `${page}?problem=${problem}` : page;
}
