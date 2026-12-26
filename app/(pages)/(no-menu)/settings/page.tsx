import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { signOut } from "@/server/access/sign-in-actions";
import { getFamily } from "@/server/family/get-family";
import { phrases } from "@/shared/phrases/en";

const { settings, states, titles } = phrases;

export const metadata = { title: titles.settings };

// Language and reminders come with the reminders feature.
export default function SettingsPage() {
  return (
    <>
      <Header title={titles.settings} />
      <div className="p-5 laptop:px-7">
        <Suspense fallback={<Message isWaiting title={states.loading} />}>
          <SignedInPerson />
        </Suspense>
      </div>
    </>
  );
}

async function SignedInPerson() {
  const user = await getSignedInUser();

  if (!user) {
    redirect("/welcome");
  }

  const name = (await getFamily())?.me.name ?? user.name ?? "";

  return (
    <Message
      title={settings.signedInAs(name)}
      text={user.isAnonymous ? settings.signOutWarning : undefined}
    >
      <form action={signOut}>
        <SubmitButton>{settings.signOut}</SubmitButton>
      </form>
    </Message>
  );
}
