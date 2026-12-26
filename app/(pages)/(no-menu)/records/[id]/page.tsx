import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { describePaper } from "@/components/papers/describe-paper";
import { PaperPhoto } from "@/components/papers/paper-photo";
import { RemovePaper } from "@/components/papers/remove-paper";
import { BackLink } from "@/components/ui/back-link";
import { Message } from "@/components/ui/message";
import { getFamily } from "@/server/family/get-family";
import { findPaper, getDoctors } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { papers, states, titles } = phrases;

export const metadata = { title: titles.paper };

type PaperPageProps = PageProps<"/records/[id]">;

export default function PaperPage({ params }: PaperPageProps) {
  return (
    <div className="mx-auto flex w-full max-w-read-width flex-1 flex-col gap-4 px-5 pt-7 pb-5">
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <SavedPaper params={params} />
      </Suspense>
    </div>
  );
}

async function SavedPaper({ params }: Pick<PaperPageProps, "params">) {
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

  const { title, detail } = describePaper(paper, await getDoctors(), getToday());
  const person = family.people.find(({ id }) => id === paper.person_id);

  return (
    <>
      <BackLink href={`/people/${paper.person_id}/papers`}>{titles.papers}</BackLink>
      <h1 className="title">{title}</h1>
      <div>
        <p className="body-strong">{detail}</p>
        {person && <p className="body yn-muted">{papers.savedFor(person.name)}</p>}
      </div>
      <PaperPhoto paper={paper} isWhole />
      {family.me.isAdmin && <RemovePaper recordId={paper.id} />}
    </>
  );
}
