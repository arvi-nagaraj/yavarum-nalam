import { Suspense } from "react";
import { MedicineList } from "@/components/medicines/medicine-list";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { findPersonForPage } from "@/server/family/find-person";
import { describeMedicine } from "@/server/medicines/describe-medicine";
import { getMedicines } from "@/server/medicines/get-medicines";
import { formatDate, getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { family, medicines: words, person: personWords, titles } = phrases;

export const metadata = { title: titles.medicines };

type MedicinesPageProps = PageProps<"/people/[id]/medicines">;

export default function MedicinesPage({ params }: MedicinesPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Medicines params={params} />
    </Suspense>
  );
}

async function Medicines({ params }: Pick<MedicinesPageProps, "params">) {
  const { person } = await findPersonForPage((await params).id);
  const medicines = await getMedicines(person.id);
  const papersPage = `/people/${person.id}/papers`;
  const today = getToday();

  if (medicines.length === 0) {
    return (
      <Message title={words.emptyTitle} text={words.emptyText(person.name)}>
        <ButtonLink href={papersPage}>{words.add}</ButtonLink>
      </Message>
    );
  }

  const newestDate =
    medicines
      .map((medicine) => medicine.document_date)
      .toSorted()
      .at(-1) ?? today;

  return (
    <>
      <MedicineList
        medicines={medicines.map((medicine) => describeMedicine(medicine, medicines, today))}
      />
      <div className="yn-split">
        <ButtonLink look="link" href={papersPage}>
          {words.add}
        </ButtonLink>
        <ButtonLink look="link" href={`${papersPage}#saved`}>
          {words.allPapers}
        </ButtonLink>
      </div>
      <div className="yn-foot">
        <div className="flex flex-col items-start justify-between laptop:flex-row laptop:items-center">
          <p className="small yn-muted">
            {personWords.updated(formatDate(newestDate, today))} {words.mayBeIncomplete}
          </p>
          <ButtonLink look="link" href="/emergency">
            {family.emergency}
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
