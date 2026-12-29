import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { describePaper, namePaper } from "@/components/papers/describe-paper";
import { PaperFacts } from "@/components/papers/paper-facts";
import { PaperPhoto } from "@/components/papers/paper-photo";
import { RemovePaper } from "@/components/papers/remove-paper";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { getFamily } from "@/server/family/get-family";
import { findPaper, getDoctors } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("paper");

type PaperPageProps = PageProps<"/[language]/records/[id]">;

export default function PaperPage({ params }: PaperPageProps) {
  return (
    <ReadPage isWide>
      <Suspense fallback={<Loading />}>
        <SavedPaper params={params} />
      </Suspense>
    </ReadPage>
  );
}

async function SavedPaper({ params }: Pick<PaperPageProps, "params">) {
  const phrases = await getPhrases();
  const { papers, titles } = phrases;
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const paper = await findPaper((await params).id);

  if (!paper) {
    notFound();
  }

  if (paper.status !== "confirmed") {
    redirect(`/records/${paper.id}/check`);
  }

  const { title, detail } = describePaper(paper, await getDoctors(), getToday(), phrases);
  // Papers made up for a sample family were never read, so they have no photo and no job.
  const hasPhoto = !(family.isSample && paper.job_id === null);
  const person = family.people.find(({ id }) => id === paper.person_id);

  return (
    <>
      <BackLink href={`/people/${paper.person_id}/records`}>{titles.papers}</BackLink>
      {/* On a laptop the paper is on the right, beside its details. */}
      <div
        className={`flex flex-col gap-4 ${hasPhoto ? "laptop:grid laptop:grid-cols-2 laptop:items-start laptop:gap-x-7" : "max-w-read-width"}`}
      >
        <div className="flex flex-col gap-4">
          <h1 className="title wrap-anywhere">{title}</h1>
          <div>
            <p className="body-strong">{detail}</p>
            {person && (
              <p className="body yn-muted">{fill(papers.savedFor, { name: person.name })}</p>
            )}
          </div>
          <PaperFacts recordId={paper.id} />
        </div>
        {hasPhoto && (
          <div className="laptop:col-start-2">
            <PaperPhoto paper={paper} isWhole>
              {family.me.isAdmin && (
                <RemovePaper recordId={paper.id} name={namePaper(paper.type, phrases)} />
              )}
            </PaperPhoto>
          </div>
        )}
      </div>
    </>
  );
}
