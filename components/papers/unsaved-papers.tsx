import { RowLink } from "@/components/ui/row-link";
import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PaperRecord } from "@/server/papers/get-papers";

const { papers: words } = phrases;

/** Only the person who added these sees them. */
export function UnsavedPapers({ papers, today }: { papers: PaperRecord[]; today: string }) {
  if (papers.length === 0) {
    return null;
  }

  return (
    <section className="pt-4">
      <h2 className="voice">{words.toCheckTitle}</h2>
      {papers.map((paper) => (
        <RowLink
          key={paper.id}
          href={`/records/${paper.id}/check`}
          title={
            paper.status === "ready" || paper.status === "failed"
              ? words.check
              : words.continueReading
          }
          detail={words.addedOn(formatDate(paper.created_at.slice(0, 10), today))}
        />
      ))}
    </section>
  );
}
