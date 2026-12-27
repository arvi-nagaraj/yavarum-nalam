import { LanguageSelect } from "@/components/language/language-select";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/access/sign-out-button";
import { CallChoices } from "@/components/calls/call-choices";
import { PageTitle } from "@/components/ui/page-title";
import { ColorSelect } from "@/components/ui/color-select";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getCallPlan } from "@/server/calls/get-calls";
import { getFamily } from "@/server/family/get-family";
import { reopenStartList } from "@/server/home/start-actions";
import { hasChoice } from "@/server/home/start-choices";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("settings");

export default async function SettingsPage() {
  const { menu, titles } = await getPhrases();
  return (
    <ReadPage>
      <PageTitle isBackOnPhoneOnly backHref="/home" backLabel={menu.home}>
        {titles.settings}
      </PageTitle>
      <LanguageSelect place="settings" />
      <ColorSelect />
      <Suspense fallback={<Loading />}>
        <SignedInPerson />
      </Suspense>
    </ReadPage>
  );
}

async function SignedInPerson() {
  const { settings, start } = await getPhrases();
  const user = await getSignedInUser();

  if (!user) {
    redirect("/");
  }

  const family = await getFamily();
  const me = family?.me;
  const plan = family && family.people.length > 1 ? await getCallPlan(family) : null;
  const name = me?.name ?? user.name ?? "";
  // Nobody can send the admin a new link.
  const warning = me?.isAdmin ? settings.adminSignOutWarning : settings.signOutWarning;

  return (
    <>
      {plan && (
        <CallChoices
          people={plan.people.map(({ person, everyDays }) => ({
            id: person.id,
            name: person.name,
            everyDays,
          }))}
          isPaused={plan.isPaused}
        />
      )}
      {me && (await hasChoice("closed", me.id)) && (
        <form action={reopenStartList}>
          <button type="submit" className="yn-link body-strong">
            {start.title}
          </button>
        </form>
      )}
      <section className="pt-4">
        <h2 className="fact">{settings.account}</h2>
        <div className="yn-split flex-wrap border-b border-line py-2">
          <p className="body min-w-0 wrap-anywhere">{name}</p>
          <SignOutButton warning={user.isAnonymous ? warning : undefined} />
        </div>
      </section>
    </>
  );
}
