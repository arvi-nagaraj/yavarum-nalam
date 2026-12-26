import { formatDate } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";
import type { PaperRecord, SavedDoctor } from "@/server/papers/get-papers";

const { papers } = phrases;

/** The word for it inside a sentence, such as "Remove this prescription". */
export function namePaper(type: PaperRecord["type"] | "" | undefined) {
  return papers.names[type || "unknown"];
}

/** "Dr. Kumar, 12 December" for a saved paper. */
export function describePaper(paper: PaperRecord, doctors: SavedDoctor[], today: string) {
  const doctor = doctors.find(({ id }) => id === paper.doctor_id);
  const from = paper.type === "lab_report" ? paper.lab_name : doctor?.name;
  const date = paper.document_date ? formatDate(paper.document_date, today) : null;

  return {
    title: paper.type ? papers.types[paper.type] : papers.unknownType,
    detail: [from, date].filter(Boolean).join(", "),
  };
}
