// Words one saved note, for Health and Ask.

import { formatDate } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";
import type { Call } from "@/server/calls/get-calls";
import type { FamilyMember } from "@/server/family/get-family";
import type { Phrases } from "@/shared/phrases/phrases";

export function describeNote(call: Call, members: FamilyMember[], today: string, phrases: Phrases) {
  const date = formatDate(call.called_on, today, phrases.language);
  const caller = members.find(({ id }) => id === call.caller_id);

  return {
    id: call.id,
    text: call.note ?? "",
    // Someone who has left the family is no longer in the list.
    source: caller ? fill(phrases.calls.noteFrom, { name: caller.name, date }) : date,
  };
}
