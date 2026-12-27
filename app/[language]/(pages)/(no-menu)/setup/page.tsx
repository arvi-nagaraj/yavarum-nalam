import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AddPeople } from "@/components/family/add-people";
import { StartFamilyForm } from "@/components/family/start-family-form";
import { Loading } from "@/components/ui/loading";
import { BackLink } from "@/components/ui/back-link";
import { FocusPage } from "@/components/ui/focus-page";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getFamily } from "@/server/family/get-family";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("setup");

export default function SetupPage({ searchParams }: PageProps<"/[language]/setup">) {
  return (
    <FocusPage>
      <Suspense fallback={<Loading />}>
        <SetupStep searchParams={searchParams} />
      </Suspense>
    </FocusPage>
  );
}

/** Everyone comes here after signing in, so it also sends people on when there is nothing to do. */
async function SetupStep({ searchParams }: Pick<PageProps<"/[language]/setup">, "searchParams">) {
  const user = await getSignedInUser();

  if (!user) {
    redirect("/");
  }

  const family = await getFamily();

  if (!family) {
    return <StartFamilyForm suggestedName={getGivenName(user.name)} />;
  }

  const isAddingMore = (await searchParams).add !== undefined;
  const isFirstTime = family.people.length === 1;

  if (!family.me.isAdmin || !(isFirstTime || isAddingMore)) {
    redirect("/home");
  }

  if (isFirstTime) {
    return <AddPeople />;
  }

  const { menu } = await getPhrases();

  return (
    <>
      <BackLink href="/home" aria-label={menu.home} />
      <AddPeople isAddingMore />
    </>
  );
}

/** "Priya" for "Priya R". A lone initial in front, as in "R Priya", is skipped. */
function getGivenName(fullName: string | null) {
  return fullName?.split(/[\s.]+/).find((part) => part.length > 1) ?? "";
}
