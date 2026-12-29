import { Suspense } from "react";
import { NewsList } from "@/components/news/news-list";
import { ButtonLink } from "@/components/ui/button";
import { PaperSaved } from "@/components/papers/paper-saved";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { getCalls } from "@/server/calls/get-calls";
import { findPersonForPage } from "@/server/family/find-person";
import { describeReading } from "@/server/health/describe-reading";
import { getReadings, type Reading } from "@/server/health/get-readings";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { listNews } from "@/server/news/list-news";
import { getDoctors, getPapers, type PaperRecord } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import type { Phrases } from "@/shared/phrases/phrases";

export const generateMetadata = createTitle("health");

type HealthPageProps = PageProps<"/[language]/people/[id]/health">;

export default function HealthPage({ params, searchParams }: HealthPageProps) {
  return (
    <Suspense fallback={<Loading page="health" />}>
      <PaperSaved searchParams={searchParams} />
      <Health params={params} />
    </Suspense>
  );
}

async function Health({ params }: Pick<HealthPageProps, "params">) {
  const phrases = await getPhrases();
  const { health, home, notebook } = phrases;
  const { family, person } = await findPersonForPage((await params).id);
  const [readings, calls, { saved }, doctors] = await Promise.all([
    getReadings(person.id),
    getCalls(person.id),
    getPapers(person.id),
    getDoctors(),
  ]);
  const news = listNews(calls, saved);
  const recordsPage = `/people/${person.id}/records`;
  const today = getToday();

  if (news.length === 0) {
    return (
      <MiddleBlock>
        <Message centered="onLaptop" title={home.noNews} text={notebook.emptyText}>
          <ButtonLink href={recordsPage}>{health.add}</ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  return (
    <>
      {/* The first row's own space is taken back, so every tab starts at the same height. */}
      <div className="-mt-3 laptop:-mt-2">
        <NewsList
          news={news}
          family={family}
          doctors={doctors}
          today={today}
          page={`/people/${person.id}/health`}
          results={
            new Map(saved.map((paper) => [paper.id, listResults(paper, readings, today, phrases)]))
          }
        />
      </div>
      <div>
        <ButtonLink icon="add" look="quiet" href={recordsPage}>
          {health.add}
        </ButtonLink>
      </div>
    </>
  );
}

/** The results on one report, in its own order. The newest of each test also gives the one before. */
function listResults(paper: PaperRecord, readings: Reading[][], today: string, phrases: Phrases) {
  return readings
    .flatMap((sameTest) =>
      sameTest.map((reading, index) => ({
        reading,
        before: index === 0 ? sameTest.at(1) : undefined,
      })),
    )
    .filter(({ reading }) => reading.record_id === paper.id)
    .sort((first, second) => first.reading.position - second.reading.position)
    .map(({ reading, before }) => {
      const result = describeReading(reading, before, today, phrases);
      // The report's own row gives the lab and the date, unless the test was on another day.
      const isSameDay = reading.measured_on === paper.document_date;

      return { ...result, source: isSameDay ? undefined : result.source };
    });
}
