import Link from "next/link";
import { NoteRow } from "@/components/calls/note-row";
import { RemoveNote } from "@/components/calls/remove-note";
import { describePaper } from "@/components/papers/describe-paper";
import { Icon } from "@/components/ui/icon";
import { ResultRow } from "@/components/ui/result-row";
import { ROUND_BUTTON_CLASSES, ROW_END } from "@/components/ui/round-button";
import { RowLink } from "@/components/ui/row-link";
import { describeNote } from "@/server/calls/describe-note";
import { getPhrases } from "@/server/language/get-phrases";
import type { Call } from "@/server/calls/get-calls";
import type { Family } from "@/server/family/get-family";
import type { News } from "@/server/news/list-news";
import type { SavedDoctor } from "@/server/papers/get-papers";
import type { TestResult } from "@/shared/schemas/ask";

type PaperResult = Omit<TestResult, "source"> & { source?: string };

type NewsListProps = {
  news: News[];
  family: Family;
  doctors: SavedDoctor[];
  today: string;
  /** Where to return after removing a note. */
  page: string;
  /** For a list about everyone. */
  hasNames?: boolean;
  /** The test results of each report, by the report's ID. */
  results?: Map<string, PaperResult[]>;
};

/** Notes, prescriptions and reports in one list, in the order it is given. */
export async function NewsList(props: NewsListProps) {
  const { news, family, doctors, today, page, hasNames = false, results } = props;
  const phrases = await getPhrases();

  return (
    <ul className="max-w-read-width">
      {news.map((entry) => {
        const person = family.people.find(({ id }) => id === entry.personId);
        const name = hasNames ? person?.name : undefined;

        if (entry.kind === "note") {
          return (
            <NoteRow
              key={entry.id}
              person={name ? { name, href: `/people/${entry.personId}/health` } : undefined}
              note={describeNote(entry.call, family.people, today, phrases)}
            >
              {canChange(entry.call, family) ? (
                <NoteButton call={entry.call} family={family} page={page} />
              ) : (
                name && (
                  <Link
                    href={`/people/${entry.personId}/health`}
                    // The words beside it are the same link.
                    aria-hidden="true"
                    tabIndex={-1}
                    className="flex-none text-action"
                  >
                    <Icon name="open" />
                  </Link>
                )
              )}
            </NoteRow>
          );
        }

        const { title, detail } = describePaper(entry.paper, doctors, today, phrases);
        const paperResults = results?.get(entry.id) ?? [];

        return (
          <li key={entry.id} className="border-b border-line last:border-b-0">
            <RowLink
              href={`/records/${entry.id}`}
              title={name ?? title}
              detail={name ? [title, detail].filter(Boolean).join(", ") : detail}
            />
            {paperResults.length > 0 && (
              <ul className="pl-5">
                {paperResults.map(({ id, ...result }) => (
                  <ResultRow key={id} {...result} />
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Only the caller can change their own words. The admin can remove anyone's. */
function canChange(call: Call, { me }: Family) {
  return call.caller_id === me.id || me.isAdmin;
}

async function NoteButton({ call, family, page }: { call: Call; family: Family; page: string }) {
  const { calls } = await getPhrases();

  if (call.caller_id === family.me.id) {
    return (
      <Link
        href={`/calls/${call.id}`}
        aria-label={calls.changeNote}
        className={`${ROUND_BUTTON_CLASSES.plain} ${ROW_END}`}
      >
        <Icon name="change" />
      </Link>
    );
  }

  return <RemoveNote callId={call.id} nextPage={page} />;
}
