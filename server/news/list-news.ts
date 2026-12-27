// Everything the family saved about each other, newest first: notes after calls, prescriptions and
// reports. Home shows the newest for each person, Health one person's, and Notebook everyone's.

import type { Call } from "@/server/calls/get-calls";
import type { PaperRecord } from "@/server/papers/get-papers";

export type News = { id: string; personId: string; date: string } & (
  { kind: "note"; call: Call } | { kind: "paper"; paper: PaperRecord }
);

export function listNews(calls: Call[], savedPapers: PaperRecord[]): News[] {
  const notes = calls
    .filter(({ note }) => note)
    .map((call) => ({
      kind: "note" as const,
      id: call.id,
      personId: call.about_id,
      date: call.called_on,
      call,
    }));
  // An old prescription added today isn't today's news, so the date written on it counts.
  const papers = savedPapers.map((paper) => ({
    kind: "paper" as const,
    id: paper.id,
    personId: paper.person_id,
    date: paper.document_date ?? "",
    paper,
  }));

  // On the same day, what someone said comes before the paper.
  return [...notes, ...papers].sort((first, second) => second.date.localeCompare(first.date));
}
