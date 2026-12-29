import Link from "next/link";
import { DueCall } from "@/components/calls/due-call";
import { HomeAskBox } from "@/components/home/home-ask-box";
import { describePaper } from "@/components/papers/describe-paper";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { describeNote } from "@/server/calls/describe-note";
import { getPhrases } from "@/server/language/get-phrases";
import { listNews, type News } from "@/server/news/list-news";
import { fill } from "@/shared/phrases/fill";
import { introducePerson } from "@/shared/phrases/introduce-person";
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

  function describeLastNote(person: FamilyMember) {
    const call = plan.calls.find(({ about_id: aboutId, note }) => aboutId === person.id && note);
    return call ? describeNote(call, family.people, today, phrases) : null;
  }

  return (
    <>
      {due && (
        // Still a list, so a screen reader hears this person as one of the family.
        <ul>
          <li className="yn-card">
            <DueCall
              // A new person's reminder must not start with the last one's words.
              key={due.person.id}
              personId={due.person.id}
              name={due.person.name}
              phone={due.phone}
              reminder={reminder}
              relation={describeRelation(due.person, phrases)}
              lastNote={describeLastNote(due.person)}
            />
          </li>
        </ul>
      )}
      {/* Before that, there is nothing to answer from. */}
      {(papers.length > 0 || plan.calls.length > 0) && <HomeAskBox />}
      <ul className="flex flex-col gap-4 laptop:gap-3">
        {others.map(({ person, phone }) => (
          <PersonLine
            key={person.id}
            person={person}
            relation={describeRelation(person, phrases)}
            phone={phone}
            news={describeLatest(person) ?? { text: phrases.home.noNews }}
            callLabel={fill(phrases.calls.call, { name: person.name })}
          />
        ))}
        <PersonLine
          person={family.me}
          relation={null}
          phone={null}
          news={describeLatest(family.me) ?? { text: phrases.family.you }}
          callLabel=""
        />
      </ul>
    </>
  );
}

type PersonLineProps = {
  person: FamilyMember;
  relation: string | null;
  phone: string | null;
  news: { text: string; source?: string };
  callLabel: string;
};

function PersonLine({ person, relation, phone, news, callLabel }: PersonLineProps) {
  return (
    <li className="flex items-center gap-3">
      {/* A laptop lines up names, words and dates, so the list reads like a page of a diary. */}
      <Link
        href={`/people/${person.id}/medicines`}
        className="grid min-h-tap-min min-w-0 flex-1 content-center gap-x-5 text-ink no-underline laptop:grid-cols-[144px_minmax(0,1fr)_minmax(0,180px)] laptop:items-baseline"
      >
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 laptop:flex-col">
          <span className="fact flex min-w-0 items-center gap-1 wrap-anywhere">
            {person.name}
            <span className="yn-muted">
              <Icon name="open" size={16} />
            </span>
          </span>
          {relation && <span className="small yn-muted">{relation}</span>}
        </span>
        <span className="body line-clamp-3 wrap-anywhere">{news.text}</span>
        <span className="small yn-muted laptop:text-right">{news.source}</span>
      </Link>
      {phone && (
        <a
          href={`tel:${phone}`}
          aria-label={callLabel}
          className={`${ROUND_BUTTON_CLASSES.plain} -mr-3 laptop:hidden!`}
        >
          <Icon name="call" />
        </a>
      )}
    </li>
  );
}

/** "Your father", for someone who doesn't know the word Appa. */
function describeRelation({ name, relation }: FamilyMember, phrases: Phrases) {
  return relation && introducePerson({ name, fullName: null, relation }, false, phrases).line;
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
    // Marks show that a relative said it, so it never reads like the app's own finding.
    return { text: fill(phrases.voice.quote, { text }), source };
  }

  if (news?.kind === "paper") {
    const { title, detail } = describePaper(news.paper, doctors, today, phrases);
    return { text: title, source: detail };
  }

  return null;
}
