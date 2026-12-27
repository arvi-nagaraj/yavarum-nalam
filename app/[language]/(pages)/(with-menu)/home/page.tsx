import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { DueCall } from "@/components/calls/due-call";
import { AskHeader } from "@/components/home/ask-header";
import { StartList } from "@/components/home/start-list";
import { TodayList, type MedicineToAsk } from "@/components/home/today-list";
import { AddPaper } from "@/components/papers/add-paper";
import { describePaper, namePaper } from "@/components/papers/describe-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { Loading } from "@/components/ui/loading";
import { MiddleBlock } from "@/components/ui/middle-block";
import { TwoColumns } from "@/components/ui/two-columns";
import { RowLink } from "@/components/ui/row-link";
import { getRecords, listSavedItems, type PersonRecords } from "@/server/ask/get-saved-items";
import { getCallPlan } from "@/server/calls/get-calls";
import { findSavedReminder } from "@/server/calls/reminder";
import { getFamily, type Family, type FamilyMember } from "@/server/family/get-family";
import { listStartSteps } from "@/server/home/list-start-steps";
import { hasChoice } from "@/server/home/start-choices";
import { findReadyQuestions } from "@/server/home/ready-questions";
import { getCaution } from "@/server/medicines/describe-medicine";
import { getMedicines } from "@/server/medicines/get-medicines";
import { getDoctors, getPapers, type PaperRecord } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";

export const generateMetadata = createTitle("home");

const MOST_PAPERS = 3;

type HomePageProps = PageProps<"/[language]/home">;

// Visits and family news come with their own features.
export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Today searchParams={searchParams} />
    </Suspense>
  );
}

async function Today({ searchParams }: Pick<HomePageProps, "searchParams">) {
  const phrases = await getPhrases();
  const { home, papers, titles } = phrases;
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const [{ toCheck, saved }, doctors, plan, { note }] = await Promise.all([
    getPapers(),
    getDoctors(),
    getCallPlan(family),
    searchParams,
  ]);
  const { due } = plan;
  const steps = listStartSteps({
    ...family,
    hasSavedPaper: saved.length > 0,
    hasAsked: await hasChoice("asked", family.me.id),
    hasChosenCalls: plan.isPaused || plan.people.some(({ everyDays }) => everyDays !== null),
  });
  const nextStep = steps.find(({ isDone }) => !isDone);
  const isStarting = nextStep !== undefined && !(await hasChoice("closed", family.me.id));
  const startList = isStarting && (
    <StartList
      steps={steps}
      myId={family.me.id}
      question={findFirstQuestion(saved, family, phrases)}
    />
  );
  const hasSavedNote = note === "saved";
  // The list of first steps asks the same thing.
  const canChoose =
    !isStarting &&
    !plan.isPaused &&
    plan.people.length > 0 &&
    plan.people.every(({ everyDays }) => everyDays === null);
  const hasCalls = due !== null || hasSavedNote || canChoose;
  const today = getToday();

  const calls = (
    <>
      {hasSavedNote && (
        <div role="status" className="border-b border-line py-3">
          <p className="body">{phrases.calls.noteSaved}</p>
        </div>
      )}
      {due && (
        <DueCall
          // A new person's reminder must not start with the last one's words.
          key={due.person.id}
          personId={due.person.id}
          name={due.person.name}
          phone={due.phone}
          reminder={findSavedReminder(due, await getMedicines(due.person.id), phrases.language)}
        />
      )}
      {canChoose && <RowLink href="/settings" title={phrases.calls.whoToCall} />}
    </>
  );

  if (saved.length === 0) {
    return (
      <PageBody>
        <MiddleBlock isWide={isStarting}>
          {startList || (
            <>
              <div className="flex flex-col gap-3 laptop:text-center">
                <h1 className="title">{home.startTitle}</h1>
                <p className="body yn-muted">{home.startText}</p>
              </div>
              <AddPaper personId={family.me.id} />
            </>
          )}
          {hasCalls && (
            <section>
              <h2 className="body-strong yn-muted">{home.todayTitle}</h2>
              {calls}
            </section>
          )}
          <div className="pt-5 empty:hidden">
            <UnsavedPapers papers={toCheck} today={today} />
          </div>
        </MiddleBlock>
      </PageBody>
    );
  }

  const records = await getRecords(family.people);
  const questions = await findReadyQuestions(family, listSavedItems(records), phrases.language);

  const toAsk = findMedicinesToAsk(records, today, phrases);
  const hasTasks = hasCalls || toCheck.length > 0 || toAsk.length > 0;

  const savedPapers = (
    <section>
      <h2 className="body-strong yn-muted">{titles.papers}</h2>
      {saved.slice(0, MOST_PAPERS).map((paper) => {
        const { title, detail } = describePaper(paper, doctors, today, phrases);
        const person = family.people.find(({ id }) => id === paper.person_id);

        return (
          <RowLink
            key={paper.id}
            href={`/records/${paper.id}`}
            title={
              person
                ? fill(home.personPaper, {
                    person: person.name,
                    paper: namePaper(paper.type, phrases),
                  })
                : title
            }
            detail={detail}
          />
        );
      })}
    </section>
  );

  return (
    <>
      {/* Until the first question, the list offers one to tap. Two places to ask would confuse. */}
      {!(isStarting && nextStep.name === "ask") && <AskHeader questions={questions} />}
      <PageBody>
        {startList && <div className="w-full max-w-read-width">{startList}</div>}
        <TwoColumns>
          {hasTasks ? (
            <>
              <TodayList papers={toCheck} medicines={toAsk} today={today}>
                {calls}
              </TodayList>
              <div className="flex flex-col gap-6 laptop:gap-4">
                {savedPapers}
                {/* Whose paper it is gets asked on the next screen, whoever's page it starts from. */}
                <AddPaper personId={family.me.id} isQuiet />
              </div>
            </>
          ) : (
            <>
              {savedPapers}
              {/* The next step has the one big button, so adding another paper stays small. */}
              {isStarting ? (
                <AddPaper personId={family.me.id} isQuiet />
              ) : (
                <section className="flex flex-col gap-3">
                  <h2 className="body-strong yn-muted">{papers.addTitle}</h2>
                  <AddPaper personId={family.me.id} />
                </section>
              )}
            </>
          )}
        </TwoColumns>
      </PageBody>
    </>
  );
}

function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full max-w-page flex-1 flex-col gap-6 px-5 pt-6 pb-7 laptop:px-7">
      {children}
    </div>
  );
}

/** About someone else's newest prescription, because its medicines are sure to be saved. */
function findFirstQuestion(saved: PaperRecord[], { people }: Family, { start }: Phrases) {
  const person = saved
    .filter(({ type }) => type === "prescription")
    .flatMap((paper) => people.find(({ id, isMe }) => id === paper.person_id && !isMe) ?? [])
    .at(0);

  return person ? fill(start.question, { person: person.name }) : null;
}

/** Medicines that the newest prescription left out, or whose days are over, each with its reason. */
function findMedicinesToAsk(
  records: PersonRecords<FamilyMember>[],
  today: string,
  phrases: Phrases,
): MedicineToAsk[] {
  return records.flatMap(({ person, medicines }) =>
    medicines.flatMap((medicine) => {
      const caution = getCaution(medicine, today, phrases);
      return caution ? [{ person, medicine, caution }] : [];
    }),
  );
}
