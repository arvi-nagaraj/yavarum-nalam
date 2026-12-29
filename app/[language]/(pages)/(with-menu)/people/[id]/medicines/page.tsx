import { Suspense } from "react";
import { MedicinesByTime } from "@/components/medicines/medicines-by-time";
import { ButtonLink } from "@/components/ui/button";
import { PaperSaved } from "@/components/papers/paper-saved";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { findPersonForPage } from "@/server/family/find-person";
import { getMedicines } from "@/server/medicines/get-medicines";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("medicines");

type MedicinesPageProps = PageProps<"/[language]/people/[id]/medicines">;

export default function MedicinesPage({ params, searchParams }: MedicinesPageProps) {
  return (
    <Suspense fallback={<Loading page="medicines" />}>
      <PaperSaved searchParams={searchParams} />
      <Medicines params={params} />
    </Suspense>
  );
}

async function Medicines({ params }: Pick<MedicinesPageProps, "params">) {
  const phrases = await getPhrases();
  const { medicines: words } = phrases;
  const { person } = await findPersonForPage((await params).id);
  const medicines = await getMedicines(person.id);
  const recordsPage = `/people/${person.id}/records`;

  if (medicines.length === 0) {
    return (
      <MiddleBlock>
        <Message
          centered="onLaptop"
          title={words.emptyTitle}
          text={fill(words.emptyText, { name: person.name })}
        >
          <ButtonLink href={recordsPage}>{words.add}</ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  return (
    <>
      <MedicinesByTime medicines={medicines} today={getToday()} />
      <ButtonLink look="quiet" icon="file" href={recordsPage}>
        {phrases.titles.papers}
      </ButtonLink>
      {/* A laptop has it in its side menu. */}
      <div className="yn-foot items-start laptop:hidden!">
        <ButtonLink look="quiet" icon="firstAid" href="/emergency">
          {phrases.menu.emergency}
        </ButtonLink>
      </div>
    </>
  );
}
