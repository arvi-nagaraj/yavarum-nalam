// Reads the signed-in person's family. The database's own rules decide which rows come back.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { ApiError } from "@/server/api-error";

const peopleSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    role: z.enum(["admin", "member"]),
    user_id: z.string().nullable(),
  }),
);
const ownWordsSchema = z.array(
  z.object({ about_id: z.string(), calls_them: z.string().nullable() }),
);
const invitesSchema = z.array(z.object({ person_id: z.string(), expires_at: z.string() }));

export type FamilyMember = {
  id: string;
  /** The word the signed-in person uses, or the family's name for them. */
  name: string;
  isAdmin: boolean;
  isMe: boolean;
  hasJoined: boolean;
  /** Only the admin can see this. */
  hasLiveInvite: boolean;
};

export type Family = { me: FamilyMember; people: FamilyMember[] };

/** Null when nobody is signed in, or their login has no family yet. */
export async function getFamily(): Promise<Family | null> {
  const user = await getSignedInUser();

  if (!user) {
    return null;
  }

  const supabase = await createServerSupabase();
  const [people, ownWords, invites] = await Promise.all([
    supabase
      .from("people")
      .select("id,name,role,user_id")
      .is("removed_at", null)
      .order("created_at")
      .order("name"),
    supabase.from("nudges").select("about_id,calls_them"),
    supabase
      .from("invites")
      .select("person_id,expires_at")
      .is("used_at", null)
      .is("revoked_at", null),
  ]);

  if (people.error || ownWords.error || invites.error) {
    console.warn("family could not be read");
    throw new ApiError("server_error");
  }

  const wordRows = ownWordsSchema.parse(ownWords.data);
  const inviteRows = invitesSchema.parse(invites.data);
  const members = peopleSchema.parse(people.data).map((person) => ({
    id: person.id,
    name: wordRows.find((row) => row.about_id === person.id)?.calls_them ?? person.name,
    isAdmin: person.role === "admin",
    isMe: person.user_id === user.id,
    hasJoined: person.user_id !== null,
    hasLiveInvite: inviteRows.some(
      (invite) => invite.person_id === person.id && new Date(invite.expires_at) > new Date(),
    ),
  }));
  const me = members.find((member) => member.isMe);

  return me ? { me, people: members } : null;
}

/** For API routes. Pages send people to the right screen instead. */
export async function requireFamily() {
  const family = await getFamily();

  if (!family) {
    throw new ApiError((await getSignedInUser()) ? "no_family" : "not_signed_in");
  }

  return family;
}
