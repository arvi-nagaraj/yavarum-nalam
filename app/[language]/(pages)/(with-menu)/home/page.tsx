import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AddPersonLink } from "@/components/family/add-person-link";
import { InviteList } from "@/components/family/invite-list";
import { HomeHeader } from "@/components/home/home-header";
import { MedicinesToAsk, type MedicineToAsk } from "@/components/home/medicines-to-ask";
import { PeopleList } from "@/components/home/people-list";
import { SampleNotice } from "@/components/home/sample-notice";
import { StartList } from "@/components/home/start-list";
import { AddPaper } from "@/components/papers/add-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { ButtonLink } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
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

type HomePageProps = PageProps<"/[language]/home">;

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<Loading />}>
      <Today searchParams={searchParams} />
    </Suspense>
  );
}

async function Today({ searchParams }: Pick<HomePageProps, "searchParams">) {
  const phrases = await getPhrases();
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
  const { me, people } = family;
  // Nobody real should join a family that is made up and gone tomorrow.
  const canInvite = me.isAdmin && !family.isSample;
  const others = people.filter(({ isMe }) => !isMe);
  const { due } = plan;
  const today = getToday();
  const steps = listStartSteps({
    ...family,
    hasSavedPaper: saved.length > 0,
    hasAsked: await hasChoice("asked", me.id),
  });
  const nextStep = steps.find(({ isDone }) => !isDone);
  // A visitor's sample family already has everything.
  const isStarting =
    !family.isSample && nextStep !== undefined && !(await hasChoice("closed", me.id));
  const hasNews = saved.length > 0 || plan.calls.some((call) => call.note);
  // Two places to ask would confuse, so the box waits until the first steps have asked once.
  const canAsk = hasNews && !(isStarting && nextStep.name === "ask");
  const records = saved.length > 0 ? await getRecords(people) : [];
  const questions = canAsk
    ? await findReadyQuestions(family, listSavedItems(records), phrases.language)
    : [];
  const reminder =
    due && findSavedReminder(due, await getMedicines(due.person.id), phrases.language);
  const canChooseCalls =
    !plan.isPaused &&
    plan.people.length > 0 &&
    plan.people.every(({ everyDays }) => everyDays === null);
  const isPaperNext = isStarting && nextStep.name === "paper";

  return (
    <>
      <HomeHeader canAsk={canAsk} questions={questions} />
      {family.isSample && <SampleNotice />}
      <PageBody>
        {/* The note itself now shows beside the person, so only a screen reader needs telling. */}
        <p role="status" className="sr-only">
          {note === "saved" && phrases.calls.noteSaved}
        </p>
        {/* The next first step already leads to a single one. */}
        {!(isPaperNext && toCheck.length === 1) && <UnsavedPapers papers={toCheck} today={today} />}
        {isStarting && (
          <div className="w-full max-w-read-width">
            <StartList
              steps={steps}
              myId={me.id}
              question={findFirstQuestion(saved, family, phrases)}
              paperToCheck={toCheck.at(0)?.id ?? null}
              others={others}
            />
          </div>
        )}
        <TwoColumns>
          <div className="flex flex-col gap-4">
            <PeopleList
              family={family}
              plan={plan}
              reminder={reminder}
              papers={saved}
              doctors={doctors}
              today={today}
            />
            {canChooseCalls && <RowLink href="/settings" title={phrases.calls.whoToCall} />}
            {canInvite && <AddPersonLink hasWords={people.length === 1} />}
          </div>
          <div className="flex flex-col gap-6">
            <MedicinesToAsk medicines={findMedicinesToAsk(records, today, phrases)} />
            {/* The list of first steps already has the big button for it. */}
            {!isPaperNext && (
              <section className="flex flex-col gap-3">
                <h2 className="body-strong yn-muted">{phrases.papers.addTitle}</h2>
                {/* Whose paper it is gets asked on the next screen, whoever's page it starts from. */}
                <AddPaper personId={me.id} isQuiet={saved.length > 0 || toCheck.length > 0} />
              </section>
            )}
            {/* The first steps show it when it comes next. */}
            {canInvite && !(isStarting && nextStep.name === "invite") && (
              <InviteList people={others} />
            )}
            <div className="laptop:hidden">
              <ButtonLink look="link" icon="firstAid" href="/emergency">
                {phrases.menu.emergency}
              </ButtonLink>
            </div>
          </div>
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
