// Keeps the chosen language in this browser, and with the person, so a new phone knows it too.

import { cookies } from "next/headers";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { isProduction } from "@/server/config";
import { LANGUAGE_COOKIE } from "@/server/language/choose-language";
import { getSavedLanguage } from "@/server/language/request-language";
import { languageSchema, type Language } from "@/shared/languages";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export async function saveLanguage(language: Language) {
  (await cookies()).set(LANGUAGE_COOKIE, language, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    maxAge: ONE_YEAR_SECONDS,
  });

  await saveWithPerson(language);
}

/** After signing in: a choice made on this phone wins, and otherwise the person's own is used. */
export async function matchLanguageToPerson() {
  const chosenHere = await getSavedLanguage();

  if (chosenHere) {
    await saveWithPerson(chosenHere);
    return;
  }

  const user = await getSignedInUser();

  if (!user) {
    return;
  }

  const supabase = await createServerSupabase();
  const { data } = await supabase.from("people").select("language").eq("user_id", user.id);
  const saved = languageSchema.safeParse(data?.at(0)?.language);

  if (saved.success) {
    await saveLanguage(saved.data);
  }
}

/** Does nothing for someone who isn't in a family yet. The browser's copy still works. */
async function saveWithPerson(language: Language) {
  const user = await getSignedInUser();

  if (!user) {
    return;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.from("people").update({ language }).eq("user_id", user.id);

  if (error) {
    console.warn(`database people language failed: ${error.code}`);
  }
}
