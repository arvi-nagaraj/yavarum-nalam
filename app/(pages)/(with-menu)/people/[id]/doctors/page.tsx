import { Suspense } from "react";
import { DoctorRow } from "@/components/doctors/doctor-row";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { getPersonDoctors } from "@/server/doctors/get-person-doctors";
import { findPersonForPage } from "@/server/family/find-person";
import { phrases } from "@/shared/phrases/en";

const { doctors: words, medicines, titles } = phrases;

export const metadata = { title: titles.doctors };

type DoctorsPageProps = PageProps<"/people/[id]/doctors">;

export default function DoctorsPage({ params }: DoctorsPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Doctors params={params} />
    </Suspense>
  );
}

async function Doctors({ params }: Pick<DoctorsPageProps, "params">) {
  const { family, person } = await findPersonForPage((await params).id);
  const doctors = await getPersonDoctors(person.id);

  if (doctors.length === 0) {
    return (
      <Message title={words.emptyTitle} text={words.emptyText(person.name)}>
        <ButtonLink href={`/people/${person.id}/papers`}>{medicines.add}</ButtonLink>
      </Message>
    );
  }

  return (
    <ul>
      {doctors.map((doctor) => (
        <DoctorRow key={doctor.id} doctor={doctor} isAdmin={family.me.isAdmin} />
      ))}
    </ul>
  );
}
