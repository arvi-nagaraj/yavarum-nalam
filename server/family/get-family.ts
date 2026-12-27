// Reads the signed-in person's family. The database's own rules decide which rows come back.

import { cache } from "react";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { ApiError } from "@/server/api-error";

const peopleSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    full_name: z.string().nullable(),
    role: z.enum(["admin", "member"]),
    state: z.string().nullable(),
    user_id: z.string().nullable(),
  }),
);
const ownWordsSchema = z.array(
  z.object({
    about_id: z.string(),
    calls_them: z.string().nullable(),
    relation: z.string().nullable(),
  }),
);
const familiesSchema = z.array(z.object({ is_sample: z.boolean() }));
const invitesSchema = z.array(z.object({ person_id: z.string(), expires_at: z.string() }));

export type FamilyMember = {
  id: string;
  /** The word the signed-in person uses, or the family's name for them. */
  name: string;
  /** What the whole family calls them. */
  familyName: string;
  /** What they are to the signed-in person, such as "grandmother". */
  relation: string | null;
  /** Where they live, such as "TN". */
  state: string | null;
  /** The name on their prescriptions. */
  fullName: string | null;
  isAdmin: boolean;
  isMe: boolean;
  hasJoined: boolean;
  /** Only the admin can see this. */
  hasLiveInvite: boolean;
};

export type Family = {
  me: FamilyMember;
  people: FamilyMember[];
  /** Made up for a visitor who is trying the app. */
  isSample: boolean;
};

/** Null when nobody is signed in, or their login has no family yet. Read once for each page. */
export const getFamily = cache(async (): Promise<Family | null> => {
  const user = await getSignedInUser();

  if (!user) {
    return null;
  }

  const supabase = await createServerSupabase();
  const [people, ownWords, invites, families] = await Promise.all([
    supabase
      .from("people")
      .select("id,name,full_name,role,state,user_id")
      .is("removed_at", null)
      .order("created_at")
      .order("name"),
    supabase.from("nudges").select("about_id,calls_them,relation"),
    supabase
      .from("invites")
      .select("person_id,expires_at")
      .is("used_at", null)
      .is("revoked_at", null),
    supabase.from("families").select("is_sample"),
  ]);

  if (people.error || ownWords.error || invites.error || families.error) {
    console.warn("family could not be read");
    throw new ApiError("server_error");
  }

  const wordRows = ownWordsSchema.parse(ownWords.data);
  const inviteRows = invitesSchema.parse(invites.data);
  const members = peopleSchema.parse(people.data).map((person) => {
    const ownWord = wordRows.find((row) => row.about_id === person.id);

    return {
      id: person.id,
      name: ownWord?.calls_them ?? person.name,
      familyName: person.name,
      relation: ownWord?.relation ?? null,
      state: person.state,
      fullName: person.full_name,
      isAdmin: person.role === "admin",
      isMe: person.user_id === user.id,
      hasJoined: person.user_id !== null,
      hasLiveInvite: inviteRows.some(
        (invite) => invite.person_id === person.id && new Date(invite.expires_at) > new Date(),
      ),
    };
  });
  const me = members.find((member) => member.isMe);

  const isSample = familiesSchema.parse(families.data).some((family) => family.is_sample);

  return me ? { me, people: members, isSample } : null;
});

/** For API routes. Pages send people to the right screen instead. */
export async function requireFamily() {
  const family = await getFamily();

  if (!family) {
    throw new ApiError((await getSignedInUser()) ? "no_family" : "not_signed_in");
  }

  return family;
}
