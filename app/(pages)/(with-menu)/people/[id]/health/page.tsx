import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { findPersonForPage } from "@/server/family/find-person";
import { getReadings, type Reading } from "@/server/health/get-readings";
import { formatDate, getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { health, states, titles } = phrases;

export const metadata = { title: titles.health };

type HealthPageProps = PageProps<"/people/[id]/health">;

export default function HealthPage({ params }: HealthPageProps) {
  return (
    <Suspense fallback={<Message isWaiting title={states.loading} />}>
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
        {readings.map(({ latest, before, labName }) => (
          <li key={latest.id} className="yn-row block! min-h-0!">
            <p className="fact wrap-anywhere">
              {getTestName(latest)} {formatValue(latest)}
            </p>
            <p className="body yn-muted">
              {[formatDate(latest.measured_on, today), labName].filter(Boolean).join(", ")}
            </p>
            {before && (
              <p className="body yn-muted">
                {health.before(formatValue(before), formatDate(before.measured_on, today))}
              </p>
            )}
          </li>
        ))}
      </ul>
      <div className="yn-foot">
        <ButtonLink look="link" href={papersPage}>
          {health.add}
        </ButtonLink>
      </div>
    </>
  );
}

function getTestName({ kind, label }: Reading) {
  return kind === "lab" ? label : health.kinds[kind];
}

function formatValue({ value_written: value, unit }: Reading) {
  return [value, unit].filter(Boolean).join(" ");
}
