import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { ResultRow } from "@/components/ui/result-row";
import { findPersonForPage } from "@/server/family/find-person";
import { describeReading } from "@/server/health/describe-reading";
import { getReadings } from "@/server/health/get-readings";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("health");

type HealthPageProps = PageProps<"/[language]/people/[id]/health">;

export default function HealthPage({ params }: HealthPageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Health params={params} />
    </Suspense>
  );
}

async function Health({ params }: Pick<HealthPageProps, "params">) {
  const phrases = await getPhrases();
  const { health } = phrases;
  const { person } = await findPersonForPage((await params).id);
  const readings = await getReadings(person.id);
  const papersPage = `/people/${person.id}/papers`;
  const today = getToday();

  if (readings.length === 0) {
    return (
      <MiddleBlock>
        {" "}
        <Message
          centered="onLaptop"
          title={health.emptyTitle}
          text={fill(health.emptyText, { name: person.name })}
        >
          <ButtonLink href={papersPage}>{health.add}</ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  return (
    <>
      {/* Narrow enough that a value is easy to match to its test. */}
      <ul className="max-w-read-width">
        {readings.map(([latest, before]) => {
          const { id, ...result } = describeReading(latest, before, today, phrases);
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
