import Link from "next/link";
import { Suspense } from "react";
import { PersonLoading } from "@/components/people/person-loading";
import { PersonTabs } from "@/components/people/person-tabs";
import { ButtonLink } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { findPersonForPage } from "@/server/family/find-person";
import { getPhrases } from "@/server/language/get-phrases";
import { introducePerson } from "@/shared/phrases/introduce-person";

type PersonLayoutProps = LayoutProps<"/[language]/people/[id]">;

export default function PersonLayout({ children, params }: PersonLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="p-5 laptop:p-7">
          <PersonLoading />
        </div>
      }
    >
      <PersonHeader params={params} />
      <div className="page-column flex w-full max-w-app flex-1 flex-col gap-5 px-5 pt-4 pb-5 laptop:px-7">
        {children}
      </div>
    </Suspense>
  );
}

async function PersonHeader({ params }: Pick<PersonLayoutProps, "params">) {
  const phrases = await getPhrases();
  const { person, family } = await findPersonForPage((await params).id);
  const { title, line } = introducePerson(person, person.id === family.me.id, phrases);

  return (
    <header className="flex w-full max-w-app flex-col px-5 pt-5 laptop:px-7 laptop:pt-6 max-[1240px]:laptop:pr-[calc(var(--space-7)*2)]">
      <div className="yn-split">
        {/* Beside the name, because the details are about this person. */}
        <div className="flex min-w-0 items-center gap-1">
          <PageTitle backHref="/home" backLabel={phrases.menu.home}>
            {title}
          </PageTitle>
          <Link
            href={`/people/${person.id}/details`}
            aria-label={phrases.titles.details}
            className={ROUND_BUTTON_CLASSES.muted}
          >
            <Icon name="details" />
          </Link>
        </div>
        <span className="flex-none">
          <ButtonLink
            look="quiet"
            icon="add"
            href={`/people/${person.id}/records`}
            aria-label={phrases.papers.addTitle}
          >
            {phrases.papers.addWord}
          </ButtonLink>
        </span>
      </div>
      {line && <p className="small yn-muted">{line}</p>}
      <PersonTabs personId={person.id} name={person.name} />
    </header>
  );
}
