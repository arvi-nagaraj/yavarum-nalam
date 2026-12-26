import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AskHeader } from "@/components/home/ask-header";
import { AddPaper } from "@/components/papers/add-paper";
import { describePaper, namePaper } from "@/components/papers/describe-paper";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { Loading } from "@/components/ui/loading";
import { MiddleBlock } from "@/components/ui/middle-block";
import { TwoColumns } from "@/components/ui/two-columns";
import { RowLink } from "@/components/ui/row-link";
import { getRecords, listSavedItems, type PersonRecords } from "@/server/ask/get-saved-items";
import { getFamily, type FamilyMember } from "@/server/family/get-family";
import { findReadyQuestions } from "@/server/home/ready-questions";
import { getCaution } from "@/server/medicines/describe-medicine";
import { getDoctors, getPapers } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("home");

const MOST_PAPERS = 3;

// Call reminders, visits and family news come with their own features.
export default function HomePage() {
  return (
    <Suspense fallback={<Loading />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  const phrases = await getPhrases();
  const { home, papers } = phrases;
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const [{ toCheck, saved }, doctors] = await Promise.all([getPapers(), getDoctors()]);
  const today = getToday();

  if (saved.length === 0) {
    return (
      <PageBody>
        <MiddleBlock>
          <div className="flex flex-col gap-3 laptop:text-center">
            <h1 className="title">{home.startTitle}</h1>
            <p className="body yn-muted">{home.startText}</p>
          </div>
          <AddPaper personId={family.me.id} />
          <UnsavedPapers papers={toCheck} today={today} />
        </MiddleBlock>
      </PageBody>
    );
  }

  const records = await getRecords(family.people);
  const questions = await findReadyQuestions(family, listSavedItems(records), phrases.language);

  return (
    <>
      <AskHeader questions={questions} />
      <PageBody>
        <TwoColumns>
          <div className="flex flex-col gap-6">
            <UnsavedPapers papers={toCheck} today={today} />
            <AskDoctor records={records} today={today} />
            <section>
              <h2 className="body-strong yn-muted">{home.newestTitle}</h2>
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
          </div>
          <section className="flex flex-col gap-3">
            <h2 className="body-strong yn-muted">{papers.addTitle}</h2>
            {/* Whose paper it is gets asked on the next screen, whoever's page it starts from. */}
            <AddPaper personId={family.me.id} />
          </section>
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

type AskDoctorProps = { records: PersonRecords<FamilyMember>[]; today: string };

/** Medicines that the newest prescription left out, or whose days are over, each with its reason. */
async function AskDoctor({ records, today }: AskDoctorProps) {
  const phrases = await getPhrases();
  const { home } = phrases;
  const toAsk = records.flatMap(({ person, medicines }) =>
    medicines.flatMap((medicine) => {
      const caution = getCaution(medicine, today, phrases);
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
          title={fill(home.personMedicine, { person: person.name, medicine: medicine.name })}
          detail={caution}
        />
      ))}
    </section>
  );
}
