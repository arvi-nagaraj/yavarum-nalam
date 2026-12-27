import Link from "next/link";
import { Suspense } from "react";
import { PersonTabs } from "@/components/people/person-tabs";
import { PageTitle } from "@/components/ui/page-title";
import { Icon } from "@/components/ui/icon";
import { Loading } from "@/components/ui/loading";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { findPersonForPage } from "@/server/family/find-person";
import { getPhrases } from "@/server/language/get-phrases";

type PersonLayoutProps = LayoutProps<"/[language]/people/[id]">;

export default function PersonLayout({ children, params }: PersonLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="p-5 laptop:p-7">
          <Loading />
        </div>
      }
    >
      <PersonHeader params={params} />
      <div className="flex w-full max-w-page flex-1 flex-col gap-4 p-5 laptop:px-7">{children}</div>
    </Suspense>
  );
}

async function PersonHeader({ params }: Pick<PersonLayoutProps, "params">) {
  const phrases = await getPhrases();
  const { person } = await findPersonForPage((await params).id);

  return (
    <header className="yn-header px-0! pt-5!">
      {/* The same width as the page below, so their edges line up. */}
      <div className="flex w-full max-w-page flex-col px-5 laptop:px-7">
        {/* Beside the name, because the details are about this person. */}
        <div className="flex items-center gap-1">
          <PageTitle isBackOnPhoneOnly backHref="/home" backLabel={phrases.menu.home}>
            {person.name}
          </PageTitle>
          <Link
            href={`/people/${person.id}/details`}
            aria-label={phrases.titles.details}
            className={ROUND_BUTTON_CLASSES.onHeader}
          >
            <Icon name="details" />
          </Link>
        </div>
        {person.fullName && person.fullName !== person.name && (
          <p className="yn-sub body">{person.fullName}</p>
        )}
        <PersonTabs personId={person.id} name={person.name} />
      </div>
    </header>
  );
}
