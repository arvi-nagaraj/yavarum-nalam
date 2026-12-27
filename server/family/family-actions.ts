"use server";
// Starting a family, adding people and making invite links. The database checks who may do each.

import { createHash, randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { isDemoSignIn } from "@/server/config";
import { getFamily } from "@/server/family/get-family";
import { callFunction } from "@/server/db/call-function";
import { getJoinPath } from "@/server/family/accept-invite";
import { tidyPhoneNumber } from "@/server/family/tidy-phone-number";
import { fill } from "@/shared/phrases/fill";
import { getRequestPhrases } from "@/server/language/request-language";
import { LONGEST_NAME_LETTERS, newPeopleSchema, type NewPeople } from "@/shared/schemas/family";

const startFamilySchema = z.object({
  name: z.string().trim().min(1).max(LONGEST_NAME_LETTERS),
});

export async function startFamily(_previousProblem: string | null, form: FormData) {
  const details = startFamilySchema.safeParse({ name: form.get("name") });

  if (!details.success) {
    return "failed";
  }

  // Someone who loses a login without an account would leave the family without its admin.
  if (!isDemoSignIn() && (await getSignedInUser())?.isAnonymous) {
    return "failed";
  }

  const { name } = details.data;
  const { setup, language } = await getRequestPhrases();

  try {
    await callFunction(await createServerSupabase(), "create_family", {
      family_name: fill(setup.familyName, { name }),
      person_name: name,
      person_language: language,
    });
  } catch {
    return "failed";
  }

  redirect("/setup");
}

type AddPeopleProblem = "phone" | "phone_taken" | "family_full" | "failed";

/** Saves everyone or nobody. It gives back what went wrong, or opens the next page. */
export async function addPeople(input: NewPeople): Promise<AddPeopleProblem> {
  const details = newPeopleSchema.safeParse(input);

  if (!details.success) {
    return "failed";
  }

  const newPeople = details.data.people.map((person) => ({
    name: person.name,
    relation: person.relation,
    full_name: person.fullName,
    phone: person.phone.trim() ? tidyPhoneNumber(person.phone) : "",
  }));

  if (newPeople.some(({ phone }) => phone === null)) {
    return "phone";
  }

  const isFirstTime = (await getFamily())?.people.length === 1;
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("add_people", {
    new_people: newPeople,
    has_agreed: details.data.hasAgreed,
  });

  if (error) {
    // Its message may hold a name or a phone number, so it stays out of the log.
    console.warn(`database add_people failed: ${error.code}`);

    if (error.message.includes("family_full")) {
      return "family_full";
    }

    return error.message.includes("people_one_phone") ? "phone_taken" : "failed";
  }

  // The first people are added from setup, and Home then says what to do next.
  redirect(isFirstTime ? "/home" : "/family");
}

/** Gives the page address for the link. It can't be read again, because only its hash is saved. */
export async function createInvite(personId: string) {
  const token = randomBytes(32).toString("base64url");

  try {
    await callFunction(await createServerSupabase(), "create_invite", {
      person_id: z.uuid().parse(personId),
      token_hash: createHash("sha256").update(token).digest("hex"),
    });
  } catch {
    return null;
  }

  refresh();

  return getJoinPath(token);
}
