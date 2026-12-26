import { formatDate } from "@/shared/format-date";
import type { Phrases } from "@/shared/phrases/phrases";
import type { PaperRecord, SavedDoctor } from "@/server/papers/get-papers";

/** The word for it inside a sentence, such as "Remove this prescription". */
export function namePaper(type: PaperRecord["type"] | "" | undefined, { papers }: Phrases) {
  return papers.names[type || "unknown"];
}

/** "Dr. Kumar, 12 December" for a saved paper. */
export function describePaper(
  paper: PaperRecord,
  doctors: SavedDoctor[],
  today: string,
  phrases: Phrases,
) {
  const { papers, language } = phrases;
  const doctor = doctors.find(({ id }) => id === paper.doctor_id);
  const from = paper.type === "lab_report" ? paper.lab_name : doctor?.name;
  const date = paper.document_date ? formatDate(paper.document_date, today, language) : null;

  return {
    title: paper.type ? papers.types[paper.type] : papers.unknownType,
    detail: [from, date].filter(Boolean).join(", "),
  };
}
