import { RowLink } from "@/components/ui/row-link";
import { getDraftNames, type PaperRecord } from "@/server/papers/get-papers";
import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PaperDraft } from "@/shared/schemas/paper";

const { papers: words } = phrases;

type DraftName = Pick<PaperDraft, "type" | "doctor"> | null | undefined;

/** Only the person who added these sees them. */
export async function UnsavedPapers({ papers, today }: { papers: PaperRecord[]; today: string }) {
  if (papers.length === 0) {
    return null;
  }

  const draftNames = await getDraftNames(papers.map(({ id }) => id));

  return (
    <section>
      <h2 className="body-strong yn-muted">{words.toCheckTitle}</h2>
      {papers.map((paper) => (
        <RowLink
          key={paper.id}
          href={`/records/${paper.id}/check`}
          title={describePaper(paper, draftNames.get(paper.id))}
          detail={words.addedOn(formatDate(paper.created_at.slice(0, 10), today))}
        />
      ))}
    </section>
  );
}

function describePaper({ status }: PaperRecord, draft: DraftName) {
  if (status === "uploaded" || status === "reading") {
    return words.continueReading;
  }

  if (!draft?.type) {
    return words.check;
  }

  const writer = draft.type === "lab_report" ? draft.doctor.hospital : draft.doctor.name;
  const type = words.types[draft.type];

  return writer.trim() ? words.from(type, writer.trim()) : type;
}
