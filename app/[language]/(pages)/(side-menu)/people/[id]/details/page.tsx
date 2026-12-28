import { Suspense } from "react";
import { InviteRow } from "@/components/family/invite-row";
import { DetailsForm } from "@/components/people/details-form";
import { BackLink } from "@/components/ui/back-link";
import { Loading } from "@/components/ui/loading";
import { ReadPage } from "@/components/ui/read-page";
import { findPersonForPage } from "@/server/family/find-person";
import { getPersonDetails } from "@/server/family/get-person-details";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import type { PersonDetails } from "@/shared/schemas/person-details";

export const generateMetadata = createTitle("details");

type DetailsPageProps = PageProps<"/[language]/people/[id]/details">;

export default function DetailsPage({ params }: DetailsPageProps) {
  return (
    <ReadPage isWide>
      <Suspense fallback={<Loading />}>
        <Details params={params} />
      </Suspense>
    </ReadPage>
  );
}

async function Details({ params }: Pick<DetailsPageProps, "params">) {
  const { family: familyWords, titles } = await getPhrases();
  const { family, person } = await findPersonForPage((await params).id);
  const details = await getPersonDetails(person.id);
  const canEdit = family.me.isAdmin || person.isMe;
  // A new phone or a cleared browser signs people out for good, unless they have an account.
  const canGiveNewLink = family.me.isAdmin && !family.isSample && person.hasJoined && !person.isMe;

  return (
    <>
      <BackLink href={`/people/${person.id}/medicines`}>{person.name}</BackLink>
      <h1 className="title">{titles.details}</h1>
      {canEdit ? (
        <DetailsForm personId={person.id} name={person.name} saved={details} />
      ) : (
        <DetailsList details={details} />
      )}
      {canGiveNewLink && (
        <section className="pt-5">
          <h2 className="body-strong yn-muted">{familyWords.lostSignIn}</h2>
          <ul>
            <InviteRow person={person} />
          </ul>
        </section>
      )}
    </>
  );
}

async function DetailsList({ details }: { details: PersonDetails }) {
  const { details: words } = await getPhrases();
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
