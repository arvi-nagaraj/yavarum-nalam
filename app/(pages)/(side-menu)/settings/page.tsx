import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/ui/back-link";
import { Message } from "@/components/ui/message";
import { ReadPage } from "@/components/ui/read-page";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { signOut } from "@/server/access/sign-in-actions";
import { getFamily } from "@/server/family/get-family";
import { phrases } from "@/shared/phrases/en";

const { menu, settings, states, titles } = phrases;

export const metadata = { title: titles.settings };

// Language and reminders come with the reminders feature.
export default function SettingsPage() {
  return (
    <ReadPage>
      <BackLink href="/family">{menu.family}</BackLink>
      <h1 className="title">{titles.settings}</h1>
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <SignedInPerson />
      </Suspense>
    </ReadPage>
  );
}

async function SignedInPerson() {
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
      <p className="body">{settings.signedInAs(name)}</p>
      {user.isAnonymous && <p className="body yn-muted">{warning}</p>}
      <form action={signOut}>
        <SubmitButton look="second">{settings.signOut}</SubmitButton>
      </form>
    </>
  );
}
