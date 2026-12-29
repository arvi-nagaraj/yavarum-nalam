import Link from "next/link";
import { DueCall } from "@/components/calls/due-call";
import { describePaper } from "@/components/papers/describe-paper";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { describeNote } from "@/server/calls/describe-note";
import { getPhrases } from "@/server/language/get-phrases";
import { listNews, type News } from "@/server/news/list-news";
import { fill } from "@/shared/phrases/fill";
import type { CallPlan } from "@/server/calls/get-calls";
import type { Family, FamilyMember } from "@/server/family/get-family";
import type { PaperRecord, SavedDoctor } from "@/server/papers/get-papers";
import type { Phrases } from "@/shared/phrases/phrases";

type PeopleListProps = {
  family: Family;
  plan: CallPlan;
  /** The saved words for the call that is due, or null while they must be written. */
  reminder: string | null;
  papers: PaperRecord[];
  doctors: SavedDoctor[];
  today: string;
};

/** Everyone, each with the newest thing the family knows. The person to call today comes first. */
export async function PeopleList(props: PeopleListProps) {
  const { family, plan, reminder, papers, doctors, today } = props;
  const phrases = await getPhrases();
  const { due } = plan;
  const others = plan.people.filter(({ person }) => person.id !== due?.person.id);
  const allNews = listNews(plan.calls, papers);

  function describeLatest(person: FamilyMember) {
    const news = allNews.find(({ personId }) => personId === person.id);
    return describeNews(news, { people: family.people, doctors, today, phrases });
  }

  return (
    // Without the first row's own space, both columns start at the same height.
    <ul className="laptop:-mt-3!">
      {due && (
        <li className="border-b border-line">
          <DueCall
            // A new person's reminder must not start with the last one's words.
            key={due.person.id}
            personId={due.person.id}
            name={due.person.name}
            phone={due.phone}
            reminder={reminder}
          />
        </li>
      )}
      {others.map(({ person, phone }) => (
        <PersonLine
          key={person.id}
          person={person}
          phone={phone}
          news={describeLatest(person) ?? { text: phrases.home.noNews }}
          callLabel={fill(phrases.calls.call, { name: person.name })}
        />
      ))}
      <PersonLine
        person={family.me}
        phone={null}
        news={describeLatest(family.me) ?? { text: phrases.family.you }}
        callLabel=""
      />
    </ul>
  );
}

type PersonLineProps = {
  person: FamilyMember;
  phone: string | null;
  news: { text: string; isQuote?: boolean; source?: string };
  callLabel: string;
};

function PersonLine({ person, phone, news, callLabel }: PersonLineProps) {
  return (
    <li className="flex items-center gap-3 border-b border-line last:border-b-0">
      <Link
        href={`/people/${person.id}/medicines`}
        className="flex min-h-tap-main min-w-0 flex-1 items-center justify-between gap-3 py-3 text-ink no-underline"
      >
        <span className="min-w-0">
          <span className="fact block wrap-anywhere">{person.name}</span>
          <span className={`body line-clamp-3 wrap-anywhere ${news.isQuote ? "" : "yn-muted"}`}>
            {news.text}
          </span>
          {news.source && <span className="small yn-muted block">{news.source}</span>}
        </span>
        {/* On a phone, the call button takes this place. */}
        <span className={`flex-none text-action ${phone ? "hidden laptop:block" : ""}`}>
          <Icon name="open" />
        </span>
      </Link>
      {phone && (
        <a
          href={`tel:${phone}`}
          aria-label={callLabel}
          className={`${ROUND_BUTTON_CLASSES.voice} laptop:hidden!`}
        >
          <Icon name="call" />
        </a>
      )}
    </li>
  );
}

type NewsDetails = {
  people: FamilyMember[];
  doctors: SavedDoctor[];
  today: string;
  phrases: Phrases;
};

function describeNews(news: News | undefined, { people, doctors, today, phrases }: NewsDetails) {
  if (news?.kind === "note") {
    const { text, source } = describeNote(news.call, people, today, phrases);
    return { text: fill(phrases.voice.quote, { text }), isQuote: true, source };
  }

  if (news?.kind === "paper") {
    const { title, detail } = describePaper(news.paper, doctors, today, phrases);
    return { text: title, source: detail };
  }

  return null;
}
