import { Suspense } from "react";
import { AddPaper } from "@/components/papers/add-paper";
import { describePaper } from "@/components/papers/describe-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { MiddleBlock } from "@/components/ui/middle-block";
import { ReadPage } from "@/components/ui/read-page";
import { RowLink } from "@/components/ui/row-link";
import { findPersonForPage } from "@/server/family/find-person";
import { getDoctors, getPapers } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("papers");

type PapersPageProps = PageProps<"/[language]/people/[id]/records">;

export default function PapersPage({ params }: PapersPageProps) {
  return (
    <ReadPage isWide>
      <Suspense fallback={<Loading page="papers" />}>
        <Papers params={params} />
      </Suspense>
    </ReadPage>
  );
}

async function Papers({ params }: Pick<PapersPageProps, "params">) {
  const phrases = await getPhrases();
  const { papers: words, titles } = phrases;
  const { person } = await findPersonForPage((await params).id);
  const [{ toCheck, saved }, doctors] = await Promise.all([getPapers(person.id), getDoctors()]);
  const today = getToday();

  const backLink = <BackLink href={`/people/${person.id}/medicines`}>{person.name}</BackLink>;

  if (saved.length === 0) {
    return (
      <>
        {backLink}
        <h1 className="title">{titles.papers}</h1>
        <MiddleBlock>
          <p className="body yn-muted laptop:text-center">{words.emptyText}</p>
          <AddPaper personId={person.id} />
          <div className="pt-5 empty:hidden">
            <UnsavedPapers papers={toCheck} today={today} />
          </div>
        </MiddleBlock>
      </>
    );
  }

  return (
    <>
      {backLink}
      <div className="flex w-full max-w-read-width flex-col gap-5">
        <div className="yn-split flex-wrap gap-y-4! laptop:-my-2">
          <h1 className="title">{titles.papers}</h1>
          <AddPaper personId={person.id} isQuiet />
        </div>
        <UnsavedPapers papers={toCheck} today={today} />
        <section>
          {/* With nothing to check there is only one list, and the title already names it. */}
          {toCheck.length > 0 && <h2 className="body-strong yn-muted">{words.savedTitle}</h2>}
          {saved.map((paper) => (
            <RowLink
              key={paper.id}
              href={`/records/${paper.id}`}
              {...describePaper(paper, doctors, today, phrases)}
            />
          ))}
        </section>
      </div>
    </>
  );
}
