import Link from "next/link";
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
import { Icon } from "@/components/ui/icon";
import { Loading } from "@/components/ui/loading";
import { RowLink } from "@/components/ui/row-link";
import { findEmergencyNumbers } from "@/shared/emergency";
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
      <HomeHeader />
      <Suspense fallback={<Loading page="home" />}>
        <Today searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Today({ searchParams }: Pick<HomePageProps, "searchParams">) {
  const [phrases, home, { note }] = await Promise.all([getPhrases(), getHome(), searchParams]);
  const { family, toCheck, saved, doctors, plan, records, steps, openStep, reminder } = home;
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
  const [{ phoneNumber }] = findEmergencyNumbers(undefined).numbers;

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
        <PeopleList
          family={family}
          plan={plan}
          reminder={reminder}
          papers={saved}
          doctors={doctors}
          today={today}
        />
        <MedicinesToAsk medicines={findMedicinesToAsk(records, today, phrases)} />
        {/* Whose paper it is gets asked on the next screen, whoever's page it starts from. */}
        {!isPaperNext && <AddPaper personId={me.id} isQuiet isOneLine />}
        {canChooseCalls && <RowLink href="/settings" title={phrases.calls.whoToCall} />}
        {/* The first steps show it when it comes next. */}
        {canInvite && openStep !== "invite" && <InviteList people={others} />}
        {canInvite && <AddPersonLink isNext={people.length === 1} />}
        {/* A laptop has it in its side menu. */}
        <Link
          href="/emergency"
          className="yn-split body mt-auto min-h-(--tap-min) text-ink no-underline laptop:hidden!"
        >
          <span className="flex items-center gap-1">
            {phrases.menu.emergency}
            <Icon name="open" size={16} />
          </span>
          <span className="yn-muted">{phoneNumber}</span>
        </Link>
      </PageBody>
    </>
  );
}

function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full max-w-app flex-1 flex-col gap-6 px-5 pt-5 pb-5 laptop:px-7 laptop:pb-7">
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
