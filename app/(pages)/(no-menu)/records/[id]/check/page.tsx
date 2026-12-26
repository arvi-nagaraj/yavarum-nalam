import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckPaper } from "@/components/papers/check-paper";
import { PaperPhoto } from "@/components/papers/paper-photo";
import { RemovePaper } from "@/components/papers/remove-paper";
import { BackLink } from "@/components/ui/back-link";
import { Message } from "@/components/ui/message";
import { getFamily } from "@/server/family/get-family";
import { findPaper, getDoctors, getPaperDraft } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { check, states, titles } = phrases;

export const metadata = { title: titles.checkPaper };

type CheckPaperPageProps = PageProps<"/records/[id]/check">;

export default function CheckPaperPage({ params }: CheckPaperPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-page flex-1 flex-col gap-4 px-5 pt-7 pb-5">
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <PaperToCheck params={params} />
      </Suspense>
    </div>
  );
}

async function PaperToCheck({ params }: Pick<CheckPaperPageProps, "params">) {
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

  return (
    <>
      <BackLink href={`/people/${paper.person_id}/papers`}>{titles.papers}</BackLink>
      <div className="grid flex-1 content-start gap-5 laptop:grid-cols-2 laptop:gap-7">
        <div className="self-start laptop:sticky laptop:top-5">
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
          <RemovePaper recordId={paper.id} />
        </div>
      </div>
    </>
  );
}
