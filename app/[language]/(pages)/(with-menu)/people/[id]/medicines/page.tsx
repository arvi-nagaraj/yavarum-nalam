import { Suspense } from "react";
import { MedicineList } from "@/components/medicines/medicine-list";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { findPersonForPage } from "@/server/family/find-person";
import { describeMedicine } from "@/server/medicines/describe-medicine";
import { getMedicines } from "@/server/medicines/get-medicines";
import { formatDate, getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("medicines");

type MedicinesPageProps = PageProps<"/[language]/people/[id]/medicines">;

export default function MedicinesPage({ params }: MedicinesPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Medicines params={params} />
    </Suspense>
  );
}

async function Medicines({ params }: Pick<MedicinesPageProps, "params">) {
  const { medicines: words, person: personWords } = await getPhrases();
  const phrases = await getPhrases();
  const { person } = await findPersonForPage((await params).id);
  const medicines = await getMedicines(person.id);
  const papersPage = `/people/${person.id}/papers`;
  const today = getToday();

  if (medicines.length === 0) {
    return (
      <MiddleBlock>
        {" "}
        <Message
          centered="onLaptop"
          title={words.emptyTitle}
          text={fill(words.emptyText, { name: person.name })}
        >
          <ButtonLink href={papersPage}>{words.add}</ButtonLink>
        </Message>
      </MiddleBlock>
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
        medicines={medicines.map((medicine) =>
          describeMedicine(medicine, medicines, today, phrases),
        )}
      />
      <div className="yn-split flex-wrap">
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
            {fill(personWords.updated, { date: formatDate(newestDate, today, phrases.language) })}{" "}
            {words.mayBeIncomplete}
          </p>
          <ButtonLink look="link" href="/emergency">
            {phrases.menu.emergency}
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
