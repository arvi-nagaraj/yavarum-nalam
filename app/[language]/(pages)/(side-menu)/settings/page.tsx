import { LanguageSelect } from "@/components/language/language-select";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/access/sign-out-button";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getFamily } from "@/server/family/get-family";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("settings");

// Reminders come with their own feature.
export default async function SettingsPage() {
  const { menu, titles } = await getPhrases();
  return (
    <ReadPage>
      <BackLink href="/family">{menu.family}</BackLink>
      <h1 className="title">{titles.settings}</h1>
      <LanguageSelect place="settings" />
      <Suspense fallback={<Loading />}>
        <SignedInPerson />
      </Suspense>
    </ReadPage>
  );
}

async function SignedInPerson() {
  const { settings } = await getPhrases();
  const user = await getSignedInUser();

  if (!user) {
    redirect("/");
  }

  const me = (await getFamily())?.me;
  const name = me?.name ?? user.name ?? "";
  // Nobody can send the admin a new link.
  const warning = me?.isAdmin ? settings.adminSignOutWarning : settings.signOutWarning;

  return (
    <>
      <p className="body">{fill(settings.signedInAs, { name })}</p>
      {user.isAnonymous && <p className="body yn-muted">{warning}</p>}
      <SignOutButton />
    </>
  );
}
