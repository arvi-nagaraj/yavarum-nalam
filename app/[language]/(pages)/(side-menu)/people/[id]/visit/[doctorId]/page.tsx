import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { PrintButton } from "@/components/visits/print-button";
import { VisitCard } from "@/components/visits/visit-card";
import { findPersonForPage } from "@/server/family/find-person";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { getVisitCard } from "@/server/visits/get-visit-card";

export const generateMetadata = createTitle("visitCard");

type VisitPageProps = PageProps<"/[language]/people/[id]/visit/[doctorId]">;

export default function VisitPage({ params }: VisitPageProps) {
  return (
    <ReadPage isWide>
      <Suspense fallback={<Loading page="visitCard" />}>
        <SavedCard params={params} />
      </Suspense>
    </ReadPage>
  );
}

async function SavedCard({ params }: Pick<VisitPageProps, "params">) {
  const { id, doctorId } = await params;
  const [{ titles }, { family, person }] = await Promise.all([getPhrases(), findPersonForPage(id)]);
  const card = await getVisitCard(person, family.people, doctorId);

  if (!card) {
    notFound();
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4 -my-3 laptop:-my-2 laptop:justify-start print:hidden">
        <div className="flex">
          <BackLink href={`/people/${person.id}/doctors`} aria-label={titles.doctors} />
        </div>
        <PrintButton />
      </div>
      <VisitCard card={card} />
    </>
  );
}
