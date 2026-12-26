import { namePaper } from "@/components/papers/describe-paper";
import { RowLink } from "@/components/ui/row-link";
import { getPhrases } from "@/server/language/get-phrases";
import { getDraftNames, type PaperRecord } from "@/server/papers/get-papers";
import { formatDate } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import type { PersonRecords } from "@/server/ask/get-saved-items";
import type { FamilyMember } from "@/server/family/get-family";
import type { PersonMedicine } from "@/server/medicines/get-medicines";
import type { PaperDraft } from "@/shared/schemas/paper";
import type { ReactNode } from "react";

export type MedicineToAsk = {
  person: PersonRecords<FamilyMember>["person"];
  medicine: PersonMedicine;
  /** Why to ask, and which doctor. */
  caution: string;
};

type TodayListProps = {
  papers: PaperRecord[];
  medicines: MedicineToAsk[];
  today: string;
  /** What comes first, such as a call to make. */
  children?: ReactNode;
};

/** Everything that waits for this person, in one list. */
export async function TodayList({ papers, medicines, today, children }: TodayListProps) {
  const phrases = await getPhrases();
  const { home, papers: words, language } = phrases;
  const draftNames = await getDraftNames(papers.map(({ id }) => id));

  function describeTask({ id, status }: PaperRecord) {
    if (status === "uploaded" || status === "reading") {
      return words.continueReading;
    }

    const draft = draftNames.get(id);
    const paper = namePaper(draft?.type, phrases);
    const writer = findWriter(draft);

    return writer ? fill(home.checkPaperFrom, { paper, writer }) : fill(home.checkPaper, { paper });
  }

  return (
    <section>
      <h2 className="body-strong yn-muted">{home.todayTitle}</h2>
      {children}
      {papers.map((paper) => (
        <RowLink
          key={paper.id}
          href={`/records/${paper.id}/check`}
          title={describeTask(paper)}
          detail={fill(words.addedOn, {
            date: formatDate(paper.created_at.slice(0, 10), today, language),
          })}
        />
      ))}
      {medicines.map(({ person, medicine, caution }) => (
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

function findWriter(draft: Pick<PaperDraft, "type" | "doctor"> | null | undefined) {
  if (!draft?.type) {
    return "";
  }

  return (draft.type === "lab_report" ? draft.doctor.hospital : draft.doctor.name).trim();
}
