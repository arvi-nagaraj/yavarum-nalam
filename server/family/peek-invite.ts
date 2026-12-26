// Reads who an invite is from and for. Opening a link must change nothing, because chat apps
// open links to build their previews.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { callFunction } from "@/server/db/call-function";

const inviteSchema = z.object({
  person_name: z.string(),
  invited_by: z.string(),
  other_names: z.array(z.string()),
});

/** Null when the link is wrong, used or too old. Nobody learns which. */
export async function peekInvite(inviteToken: string) {
  const supabase = await createServerSupabase();
  const rows = await callFunction(supabase, "peek_invite", { invite_token: inviteToken });
  const [invite] = z.array(inviteSchema).parse(rows);

  return invite
    ? { personName: invite.person_name, inviter: invite.invited_by, others: invite.other_names }
    : null;
}
