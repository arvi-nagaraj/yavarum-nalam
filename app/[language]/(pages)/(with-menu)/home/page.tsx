import { Suspense, type ReactNode } from "react";
import { AddPersonLink } from "@/components/family/add-person-link";
import { InviteList } from "@/components/family/invite-list";
import { HomeAskBox } from "@/components/home/home-ask-box";
import { HomeHeader } from "@/components/home/home-header";
import { MedicinesToAsk, type MedicineToAsk } from "@/components/home/medicines-to-ask";
import { PeopleList } from "@/components/home/people-list";
import { ReadyQuestions } from "@/components/home/ready-questions";
import { SampleNotice } from "@/components/home/sample-notice";
import { StartList } from "@/components/home/start-list";
import { LetterLine } from "@/components/letters/letter-line";
import { AddPaper } from "@/components/papers/add-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { ButtonLink } from "@/components/ui/button";
import { PlayableKolam } from "@/components/ui/playable-kolam";
import { Loading } from "@/components/ui/loading";
import { TwoColumns } from "@/components/ui/two-columns";
import { RowLink } from "@/components/ui/row-link";
import type { PersonRecords } from "@/server/ask/get-saved-items";
import type { Family, FamilyMember } from "@/server/family/get-family";
import { getHome } from "@/server/home/get-home";
import { getCaution } from "@/server/medicines/describe-medicine";
import type { PaperRecord } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";
import type { Phrases } from "@/shared/phrases/phrases";

export const generateMetadata = createTitle("home");

type HomePageProps = PageProps<"/[language]/home">;

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <>
      <HomeHeader>
        {/* Keeps the box's place, so the page below doesn't jump when it comes. */}
        <Suspense fallback={<div className="h-(--tap-main)" />}>
          <HomeAsk />
        </Suspense>
      </HomeHeader>
      <Suspense fallback={<Loading />}>
        <Today searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Left out when there is nothing saved to ask about, or the list of first steps already asks. */
async function HomeAsk() {
  const { canAsk, questions, expectedQuestions } = await getHome();

  return (
    canAsk && (
      <>
        {/* Without the box, the header is too short for it. Still until a click, because Home is opened daily. */}
        <PlayableKolam
          isStillAtFirst
          className="yn-kolam top-0! right-7! hidden size-[calc(var(--space-7)*4)] laptop:block"
        />
        <HomeAskBox />
        {/* Tall enough for the kolam, even when there are no questions. */}
        <div className="laptop:min-h-[calc(var(--space-7)*1.5)]">
          <ReadyQuestions
            key={questions?.join() ?? ""}
            questions={questions}
            expectedCount={expectedQuestions}
          />
        </div>
      </>
    )
  );
}

async function Today({ searchParams }: Pick<HomePageProps, "searchParams">) {
  const [phrases, home, { note }] = await Promise.all([getPhrases(), getHome(), searchParams]);
  const { family, toCheck, saved, doctors, plan, records, steps, openStep, reminder, letter } =
    home;
  const { me, people } = family;
  // Nobody real should join a family that is made up and gone tomorrow.
  const canInvite = me.isAdmin && !family.isSample;
  const others = people.filter(({ isMe }) => !isMe);
  const today = getToday();
  const canChooseCalls =
    !plan.isPaused &&
    plan.people.length > 0 &&
    plan.people.every(({ everyDays }) => everyDays === null);
  const isPaperNext = openStep === "paper";

  return (
    <>
      {family.isSample && <SampleNotice />}
      <PageBody>
        {/* The note itself now shows beside the person, so only a screen reader needs telling. */}
        <p role="status" className="sr-only">
          {note === "saved" && phrases.calls.noteSaved}
        </p>
        {/* The next first step already leads to a single one. */}
        {!(isPaperNext && toCheck.length === 1) && <UnsavedPapers papers={toCheck} today={today} />}
        {openStep && (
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
            {letter && (
              <LetterLine
                key={`${letter.date} ${letter.written !== null}`}
                isWritten={letter.written !== null}
              />
            )}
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
            {canInvite && openStep !== "invite" && <InviteList people={others} />}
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
