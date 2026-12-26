import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { ResultRow } from "@/components/ui/result-row";
import { findPersonForPage } from "@/server/family/find-person";
import { describeReading } from "@/server/health/describe-reading";
import { getReadings } from "@/server/health/get-readings";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { health, titles } = phrases;

export const metadata = { title: titles.health };

type HealthPageProps = PageProps<"/people/[id]/health">;

export default function HealthPage({ params }: HealthPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Health params={params} />
    </Suspense>
  );
}

async function Health({ params }: Pick<HealthPageProps, "params">) {
  const { person } = await findPersonForPage((await params).id);
  const readings = await getReadings(person.id);
  const papersPage = `/people/${person.id}/papers`;
  const today = getToday();

  if (readings.length === 0) {
    return (
      <Message title={health.emptyTitle} text={health.emptyText(person.name)}>
        <ButtonLink href={papersPage}>{health.add}</ButtonLink>
      </Message>
    );
  }

  return (
    <>
      <ul>
        {readings.map(([latest, before]) => {
          const { id, ...result } = describeReading(latest, before, today);
          return <ResultRow key={id} {...result} />;
        })}
      </ul>
      <div className="yn-foot">
        <ButtonLink look="link" href={papersPage}>
          {health.add}
        </ButtonLink>
      </div>
    </>
  );
}
