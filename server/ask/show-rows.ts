// The saved facts under an answer, word for word from the records.

import { describeNote } from "@/server/calls/describe-note";
import { describeReading } from "@/server/health/describe-reading";
import { describeMedicine } from "@/server/medicines/describe-medicine";
import { getToday } from "@/shared/format-date";
import type { CollectedFacts } from "@/server/ask/collect-facts";
import type { PersonRecords } from "@/server/ask/get-saved-items";
import type { Family, FamilyMember } from "@/server/family/get-family";
import type { PersonFacts } from "@/server/sarvam/request-answer";
import type { Phrases } from "@/shared/phrases/phrases";
import type { PersonRows } from "@/shared/schemas/ask";

/** One group for each person who has something to show. */
export function showRows(
  chosen: PersonFacts[],
  { rows }: CollectedFacts,
  records: PersonRecords<FamilyMember>[],
  family: Family,
  phrases: Phrases,
): PersonRows[] {
  const today = getToday();

  return chosen.flatMap(({ notes, medicines, tests }, index) => {
    const { person, medicines: allMedicines } = records[index];
    const own = [...notes, ...medicines, ...tests].flatMap(({ id }) => rows.get(id) ?? []);
    const resultIds = own.flatMap((entry) => (entry.kind === "result" ? entry.row.id : []));

    return own.length === 0
      ? []
      : {
          id: person.id,
          name: person.name,
          notes: own.flatMap((entry) =>
            entry.kind === "note" ? describeNote(entry.row, family.people, today, phrases) : [],
          ),
          medicines: own.flatMap((entry) =>
            entry.kind === "medicine"
              ? describeMedicine(entry.row, allMedicines, today, phrases)
              : [],
          ),
          results: own.flatMap((entry) => {
            if (entry.kind !== "result") {
              return [];
            }

            // The one before has its own row here, so it isn't said twice.
            const before = resultIds.includes(entry.before?.id ?? "") ? undefined : entry.before;
            return describeReading(entry.row, before, today, phrases);
          }),
        };
  });
}
