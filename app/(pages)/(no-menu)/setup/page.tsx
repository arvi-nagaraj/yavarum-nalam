import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AddPeople } from "@/components/family/add-people";
import { StartFamilyForm } from "@/components/family/start-family-form";
import { Message } from "@/components/ui/message";
import { NarrowPage } from "@/components/ui/narrow-page";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getFamily } from "@/server/family/get-family";
import { phrases } from "@/shared/phrases/en";

const { setup, states, titles } = phrases;

export const metadata = { title: titles.setup };

export default function SetupPage({ searchParams }: PageProps<"/setup">) {
  return (
    <NarrowPage>
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <SetupStep searchParams={searchParams} />
      </Suspense>
    </NarrowPage>
  );
}

/** Everyone comes here after signing in, so it also sends people on when there is nothing to do. */
async function SetupStep({ searchParams }: Pick<PageProps<"/setup">, "searchParams">) {
  const user = await getSignedInUser();

  if (!user) {
    redirect("/welcome");
  }

  const family = await getFamily();

  if (!family) {
    return (
      <>
        <h1 className="title">{setup.start}</h1>
        <StartFamilyForm suggestedName={getGivenName(user.name)} />
      </>
    );
  }

  const isAddingMore = (await searchParams).add !== undefined;
  const isFirstTime = family.people.length === 1;

  if (!family.me.isAdmin || !(isFirstTime || isAddingMore)) {
    redirect("/family");
  }

  return <AddPeople />;
}

/** "Priya" for "Priya R". A lone initial in front, as in "R Priya", is skipped. */
function getGivenName(fullName: string | null) {
  return fullName?.split(/[\s.]+/).find((part) => part.length > 1) ?? "";
}
