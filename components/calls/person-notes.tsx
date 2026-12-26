import Link from "next/link";
import { NoteRow } from "@/components/calls/note-row";
import { RemoveNote } from "@/components/calls/remove-note";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { describeNote } from "@/server/calls/describe-note";
import { getPhrases } from "@/server/language/get-phrases";
import type { Call } from "@/server/calls/get-calls";
import type { Family } from "@/server/family/get-family";

type PersonNotesProps = { calls: Call[]; family: Family; today: string; page: string };

/** What the family wrote after calling this person. Only the caller can change their own words. */
export async function PersonNotes({ calls, family, today, page }: PersonNotesProps) {
  const phrases = await getPhrases();

  return (
    <section className="max-w-read-width">
      <h2 className="body-strong yn-muted">{phrases.calls.notesTitle}</h2>
      <ul>
        {calls.map((call) => (
          <NoteRow key={call.id} note={describeNote(call, family.people, today, phrases)}>
            {call.caller_id === family.me.id && (
              <Link
                href={`/calls/${call.id}`}
                aria-label={phrases.calls.changeNote}
                className={`${ROUND_BUTTON_CLASSES.plain} ${TIP_ON_LEFT}`}
              >
                <Icon name="change" />
              </Link>
            )}
            {call.caller_id !== family.me.id && family.me.isAdmin && (
              <RemoveNote callId={call.id} nextPage={page} />
            )}
          </NoteRow>
        ))}
      </ul>
    </section>
  );
}
