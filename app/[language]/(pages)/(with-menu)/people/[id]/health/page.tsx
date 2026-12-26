import Link from "next/link";
import { Suspense } from "react";
import { PersonNotes } from "@/components/calls/person-notes";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { ResultRow } from "@/components/ui/result-row";
import { getCalls } from "@/server/calls/get-calls";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { findPersonForPage } from "@/server/family/find-person";
import { describeReading } from "@/server/health/describe-reading";
import { getReadings } from "@/server/health/get-readings";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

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
  const { family, person } = await findPersonForPage((await params).id);
  const [readings, calls] = await Promise.all([getReadings(person.id), getCalls(person.id)]);
  const notedCalls = calls.filter(({ note }) => note);
  const recordsPage = `/people/${person.id}/records`;
  const today = getToday();

  if (readings.length === 0 && notedCalls.length === 0) {
    return (
      <MiddleBlock>
        <Message centered="onLaptop" title={health.emptyTitle}>
          <ButtonLink href={recordsPage}>{health.add}</ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  return (
    <>
      {notedCalls.length > 0 && (
        <PersonNotes
          calls={notedCalls}
          family={family}
          today={today}
          page={`/people/${person.id}/health`}
        />
      )}
      {/* Narrow enough that a value is easy to match to its test. */}
      {readings.length > 0 && (
        <section className="max-w-read-width">
          {notedCalls.length > 0 && <h2 className="body-strong yn-muted">{health.resultsTitle}</h2>}
          <ul>
            {readings.map(([latest, before]) => {
              const { id, ...result } = describeReading(latest, before, today, phrases);
              return <ResultRow key={id} {...result} />;
            })}
          </ul>
        </section>
      )}
      <Link href={recordsPage} aria-label={health.add} className={ROUND_BUTTON_CLASSES.second}>
        <Icon name="add" />
      </Link>
    </>
  );
}
