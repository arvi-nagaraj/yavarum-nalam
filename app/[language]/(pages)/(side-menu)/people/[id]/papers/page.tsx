import { Suspense } from "react";
import { AddPaper } from "@/components/papers/add-paper";
import { describePaper } from "@/components/papers/describe-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { TwoColumns } from "@/components/ui/two-columns";
import { RowLink } from "@/components/ui/row-link";
import { findPersonForPage } from "@/server/family/find-person";
import { getDoctors, getPapers } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("papers");

type PapersPageProps = PageProps<"/[language]/people/[id]/papers">;

export default function PapersPage({ params }: PapersPageProps) {
  return (
    <ReadPage isWide>
      <Suspense fallback={<Loading />}>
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

  return (
    <>
      <BackLink href={`/people/${person.id}/medicines`}>{person.name}</BackLink>
      <h1 className="title">{titles.papers}</h1>
      <TwoColumns>
        <div className="flex flex-col gap-4">
          <AddPaper personId={person.id} />
          <UnsavedPapers papers={toCheck} today={today} />
        </div>
        <section id="saved">
          <h2 className="body-strong yn-muted">{words.savedTitle}</h2>
          {saved.length === 0 && <p className="body yn-muted">{words.emptyText}</p>}
          {saved.map((paper) => (
            <RowLink
              key={paper.id}
              href={`/records/${paper.id}`}
              {...describePaper(paper, doctors, today, phrases)}
            />
          ))}
        </section>
      </TwoColumns>
    </>
  );
}
