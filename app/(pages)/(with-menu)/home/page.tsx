import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AskHeader } from "@/components/home/ask-header";
import { AddPaper } from "@/components/papers/add-paper";
import { describePaper } from "@/components/papers/describe-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { Message } from "@/components/ui/message";
import { RowLink } from "@/components/ui/row-link";
import { getRecords, listSavedItems, type PersonRecords } from "@/server/ask/get-saved-items";
import { getFamily, type FamilyMember } from "@/server/family/get-family";
import { findReadyQuestions } from "@/server/home/ready-questions";
import { getCaution } from "@/server/medicines/describe-medicine";
import { getDoctors, getPapers } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { home, papers, states, titles } = phrases;

export const metadata = { title: titles.home };

const MOST_PAPERS = 3;

// Call reminders, visits and family news come with their own features.
export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="p-5 laptop:px-7">
          <Message isWaiting title={states.loading} />
        </div>
      }
    >
      <Today />
    </Suspense>
  );
}

async function Today() {
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const [{ toCheck, saved }, doctors] = await Promise.all([getPapers(), getDoctors()]);
  const today = getToday();

  if (saved.length === 0) {
    return (
      <PageBody>
        <h1 className="title">{home.startTitle}</h1>
        <p className="body yn-muted">{home.startText}</p>
        <UnsavedPapers papers={toCheck} today={today} />
        <AddPaper personId={family.me.id} />
      </PageBody>
    );
  }

  const records = await getRecords(family.people);
  const questions = await findReadyQuestions(family, listSavedItems(records));

  return (
    <>
      <AskHeader questions={questions} />
      <PageBody>
        <UnsavedPapers papers={toCheck} today={today} />
        <AskDoctor records={records} today={today} />
        <section>
          <h2 className="body-strong yn-muted">{home.newestTitle}</h2>
          {saved.slice(0, MOST_PAPERS).map((paper) => {
            const { title, detail } = describePaper(paper, doctors, today);
            const person = family.people.find(({ id }) => id === paper.person_id);

            return (
              <RowLink
                key={paper.id}
                href={`/records/${paper.id}`}
                title={person ? home.personPaper(person.name, title) : title}
                detail={detail}
              />
            );
          })}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="body-strong yn-muted">{papers.addTitle}</h2>
          {/* Whose paper it is gets asked on the next screen, whoever's page it starts from. */}
          <AddPaper personId={family.me.id} />
        </section>
      </PageBody>
    </>
  );
}

function PageBody({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full max-w-read-width flex-1 flex-col gap-6 px-5 pt-6 pb-7 laptop:px-7">
      {children}
    </div>
  );
}

type AskDoctorProps = { records: PersonRecords<FamilyMember>[]; today: string };

/** Medicines that the newest prescription left out, or whose days are over, each with its reason. */
function AskDoctor({ records, today }: AskDoctorProps) {
  const toAsk = records.flatMap(({ person, medicines }) =>
    medicines.flatMap((medicine) => {
      const caution = getCaution(medicine, today);
      return caution ? [{ person, medicine, caution }] : [];
    }),
  );

  if (toAsk.length === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="body-strong yn-muted">{home.askDoctorTitle}</h2>
      {toAsk.map(({ person, medicine, caution }) => (
        <RowLink
          key={medicine.id}
          href={`/people/${person.id}/medicines`}
          title={home.personMedicine(person.name, medicine.name)}
          detail={caution}
        />
      ))}
    </section>
  );
}
