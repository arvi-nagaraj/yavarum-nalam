import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckPaper } from "@/components/papers/check-paper";
import { namePaper } from "@/components/papers/describe-paper";
import { PaperPhoto } from "@/components/papers/paper-photo";
import { RemovePaper } from "@/components/papers/remove-paper";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { getFamily } from "@/server/family/get-family";
import { findPaper, getDoctors, getPaperDraft } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("checkPaper");

type CheckPaperPageProps = PageProps<"/[language]/records/[id]/check">;

export default function CheckPaperPage({ params }: CheckPaperPageProps) {
  return (
    <div className="flex w-full max-w-page flex-1 flex-col gap-4 px-5 pt-7 pb-5 laptop:px-7">
      <Suspense fallback={<Loading />}>
        <PaperToCheck params={params} />
      </Suspense>
    </div>
  );
}

async function PaperToCheck({ params }: Pick<CheckPaperPageProps, "params">) {
  const phrases = await getPhrases();
  const { check, titles } = phrases;
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const paper = await findPaper((await params).id);

  if (!paper) {
    notFound();
  }

  if (paper.status === "confirmed") {
    redirect(`/records/${paper.id}`);
  }

  const [draft, doctors] = await Promise.all([getPaperDraft(paper.id), getDoctors()]);

  // A PDF opens on its own page, so only a photo needs a place beside the form.
  const isPdf = paper.file_type === "application/pdf";
  const columns = isPdf
    ? "max-w-[calc(var(--read-width)-var(--space-7)*2)]"
    : "laptop:grid-cols-2 laptop:gap-7";

  return (
    <>
      <BackLink href={`/people/${paper.person_id}/papers`}>{titles.papers}</BackLink>
      <div className={`grid flex-1 content-start gap-5 ${columns}`}>
        <div className={isPdf ? "" : "self-start laptop:sticky laptop:top-5"}>
          <PaperPhoto paper={paper} />
        </div>
        <div className="flex flex-col gap-4">
          {paper.status === "failed" && <p className="body-strong">{check.unreadable}</p>}
          <CheckPaper
            // A new draft must start the check screen again.
            key={paper.status}
            recordId={paper.id}
            isReading={paper.status === "uploaded" || paper.status === "reading"}
            draft={draft}
            people={family.people.map(({ id, name, fullName }) => ({ id, name, fullName }))}
            doctors={doctors}
            today={getToday()}
          />
          <div className="mt-5 border-t border-line pt-3">
            <RemovePaper recordId={paper.id} name={namePaper(draft?.type, phrases)} />
          </div>
        </div>
      </div>
    </>
  );
}
