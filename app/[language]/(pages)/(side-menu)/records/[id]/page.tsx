import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { describePaper, namePaper } from "@/components/papers/describe-paper";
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
  const isPdf = paper.file_type === "application/pdf";
  const person = family.people.find(({ id }) => id === paper.person_id);

  return (
    <>
      <BackLink href={`/people/${paper.person_id}/papers`}>{titles.papers}</BackLink>
      {/* On a laptop the photo is on the right, beside its details and the way to remove it. */}
      <div className="flex flex-col gap-4 laptop:grid laptop:grid-cols-2 laptop:grid-rows-[auto_1fr] laptop:items-start laptop:gap-x-7">
        <div className="flex flex-col gap-4">
          <h1 className="title">{title}</h1>
          <div>
            <p className="body-strong">{detail}</p>
            {person && (
              <p className="body yn-muted">{fill(papers.savedFor, { name: person.name })}</p>
            )}
          </div>
        </div>
        <div className={isPdf ? "" : "laptop:col-start-2 laptop:row-span-2 laptop:row-start-1"}>
          <PaperPhoto paper={paper} isWhole />
        </div>
        {family.me.isAdmin && (
          <div className="laptop:col-start-1">
            <RemovePaper recordId={paper.id} name={namePaper(paper.type, phrases)} />
          </div>
        )}
      </div>
    </>
  );
}
