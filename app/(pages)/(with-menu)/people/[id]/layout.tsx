import { Suspense } from "react";
import { PersonTabs } from "@/components/people/person-tabs";
import { BackLink } from "@/components/ui/back-link";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { findPersonForPage } from "@/server/family/find-person";
import { phrases } from "@/shared/phrases/en";

type PersonLayoutProps = LayoutProps<"/people/[id]">;

export default function PersonLayout({ children, params }: PersonLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="p-5 laptop:p-7">
          <Message isWaiting title={phrases.states.loading} />
        </div>
      }
    >
      <PersonHeader params={params} />
      <div className="flex w-full max-w-read-width flex-1 flex-col gap-4 p-5 laptop:px-7">
        {children}
      </div>
    </Suspense>
  );
}

async function PersonHeader({ params }: Pick<PersonLayoutProps, "params">) {
  const { person } = await findPersonForPage((await params).id);

  return (
    <header className="yn-header gap-0! pt-5! laptop:px-7!">
      <div className="yn-split">
        <BackLink href="/family">{phrases.person.back}</BackLink>
        <ButtonLink look="link" href={`/people/${person.id}/details`}>
          {phrases.titles.details}
        </ButtonLink>
      </div>
      <h1 className="title wrap-anywhere">{person.name}</h1>
      {person.fullName && person.fullName !== person.name && (
        <p className="yn-sub body">{person.fullName}</p>
      )}
      <PersonTabs personId={person.id} name={person.name} />
    </header>
  );
}
