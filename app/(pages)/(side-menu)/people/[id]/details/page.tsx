import { Suspense } from "react";
import { DetailsForm } from "@/components/people/details-form";
import { BackLink } from "@/components/ui/back-link";
import { Message } from "@/components/ui/message";
import { ReadPage } from "@/components/ui/read-page";
import { findPersonForPage } from "@/server/family/find-person";
import { getPersonDetails } from "@/server/family/get-person-details";
import { phrases } from "@/shared/phrases/en";
import type { PersonDetails } from "@/shared/schemas/person-details";

const { details: words, states, titles } = phrases;

export const metadata = { title: titles.details };

type DetailsPageProps = PageProps<"/people/[id]/details">;

export default function DetailsPage({ params }: DetailsPageProps) {
  return (
    <ReadPage>
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <Details params={params} />
      </Suspense>
    </ReadPage>
  );
}

async function Details({ params }: Pick<DetailsPageProps, "params">) {
  const { family, person } = await findPersonForPage((await params).id);
  const details = await getPersonDetails(person.id);
  const canEdit = family.me.isAdmin || person.isMe;

  return (
    <>
      <BackLink href={`/people/${person.id}/medicines`}>{person.name}</BackLink>
      <h1 className="title">{titles.details}</h1>
      {canEdit ? (
        <DetailsForm personId={person.id} name={person.name} saved={details} />
      ) : (
        <DetailsList details={details} />
      )}
    </>
  );
}

function DetailsList({ details }: { details: PersonDetails }) {
  const rows = [
    [words.birthYear, details.birth_year],
    [words.sex, details.sex && words.sexes[details.sex]],
    [words.bloodGroup, details.blood_group],
    [words.allergies, details.allergies],
    [words.conditions, details.conditions],
  ].filter(([, value]) => value);

  if (rows.length === 0) {
    return <p className="body yn-muted">{words.empty}</p>;
  }

  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label} className="yn-row block! min-h-0!">
          <dt className="body yn-muted">{label}</dt>
          <dd className="fact m-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
