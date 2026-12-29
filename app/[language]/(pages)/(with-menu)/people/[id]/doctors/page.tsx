import { Suspense } from "react";
import { DoctorRow } from "@/components/doctors/doctor-row";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { getPersonDoctors } from "@/server/doctors/get-person-doctors";
import { findPersonForPage } from "@/server/family/find-person";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("doctors");

type DoctorsPageProps = PageProps<"/[language]/people/[id]/doctors">;

export default function DoctorsPage({ params }: DoctorsPageProps) {
  return (
    <Suspense fallback={<Loading page="doctors" />}>
      <Doctors params={params} />
    </Suspense>
  );
}

async function Doctors({ params }: Pick<DoctorsPageProps, "params">) {
  const { doctors: words, medicines } = await getPhrases();
  const { family, person } = await findPersonForPage((await params).id);
  const doctors = await getPersonDoctors(person.id);

  if (doctors.length === 0) {
    return (
      <MiddleBlock>
        {" "}
        <Message
          centered="onLaptop"
          title={words.emptyTitle}
          text={fill(words.emptyText, { name: person.name })}
        >
          <ButtonLink href={`/people/${person.id}/records`}>{medicines.add}</ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  return (
    // The first row's own space is taken back, so every tab starts at the same height.
    <ul className="-mt-4! laptop:*:border-b-0! laptop:grid laptop:grid-cols-2 laptop:gap-x-[calc(var(--space-7)*1.5)]">
      {doctors.map((doctor) => (
        <DoctorRow
          key={doctor.id}
          doctor={doctor}
          personId={person.id}
          isAdmin={family.me.isAdmin}
        />
      ))}
    </ul>
  );
}
