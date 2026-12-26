import { Suspense } from "react";
import { MedicineList } from "@/components/medicines/medicine-list";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { findPersonForPage } from "@/server/family/find-person";
import { describeMedicine } from "@/server/medicines/describe-medicine";
import { getMedicines } from "@/server/medicines/get-medicines";
import { getToday } from "@/shared/format-date";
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
  const phrases = await getPhrases();
  const { medicines: words } = phrases;
  const { person } = await findPersonForPage((await params).id);
  const medicines = await getMedicines(person.id);
  const papersPage = `/people/${person.id}/papers`;
  const today = getToday();

  if (medicines.length === 0) {
    return (
      <MiddleBlock>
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

  return (
    <>
      <MedicineList
        medicines={medicines.map((medicine) =>
          describeMedicine(medicine, medicines, today, phrases),
        )}
      />
      <ButtonLink look="link" href={papersPage}>
        {phrases.titles.papers}
      </ButtonLink>
      <div className="yn-foot">
        <div className="flex flex-col items-start">
          <p className="body yn-muted">{words.mayBeIncomplete}</p>
          {/* A laptop has it in its side menu. */}
          <span className="laptop:hidden">
            <ButtonLink look="link" icon="firstAid" href="/emergency">
              {phrases.menu.emergency}
            </ButtonLink>
          </span>
        </div>
      </div>
    </>
  );
}
