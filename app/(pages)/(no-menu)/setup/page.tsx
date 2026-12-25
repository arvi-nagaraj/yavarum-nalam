import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { signOut } from "@/server/access/sign-in-actions";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.setup };

// Temporary: adding the family comes next.
export default function SetupPage() {
  return (
    <>
      <Header title={phrases.titles.setup} />
      <div className="p-5 laptop:px-7">
        <Suspense fallback={<Message isWaiting title={phrases.states.loading} />}>
          <SignedInMessage />
        </Suspense>
      </div>
    </>
  );
}

async function SignedInMessage() {
  const user = await getSignedInUser();

  if (!user) {
    redirect("/welcome");
  }

  return (
    <Message title={phrases.setup.signedIn} text={user.name ?? undefined}>
      <form action={signOut}>
        <Button type="submit">{phrases.setup.signOut}</Button>
      </form>
    </Message>
  );
}
