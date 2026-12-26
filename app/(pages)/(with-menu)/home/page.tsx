import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UnsavedPapers } from "@/components/papers/unsaved-papers";
import { Message } from "@/components/ui/message";
import { RowLink } from "@/components/ui/row-link";
import { getFamily } from "@/server/family/get-family";
import { getPapers } from "@/server/papers/get-papers";
import { getToday } from "@/shared/format-date";
import { phrases } from "@/shared/phrases/en";

const { home, states, titles } = phrases;

export const metadata = { title: titles.home };

// Calls, visits and family news come with their own features.
export default function HomePage() {
  return (
    <div className="flex w-full max-w-read-width flex-1 flex-col gap-4 px-5 pt-7 pb-5 laptop:px-7">
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <Today />
      </Suspense>
    </div>
  );
}

async function Today() {
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const { toCheck, saved } = await getPapers();
  const isFirstDay = saved.length === 0;
  const others = family.people.filter((person) => !person.isMe);

  return (
    <>
      <h1 className="title">{isFirstDay ? home.startTitle : titles.home}</h1>
      {isFirstDay && <p className="body yn-muted">{home.startText}</p>}
      <div>
        {[...others, family.me].map((person) => (
          <RowLink
            key={person.id}
            href={`/people/${person.id}/${isFirstDay ? "papers" : "medicines"}`}
            title={person.name}
          />
        ))}
      </div>
      <UnsavedPapers papers={toCheck} today={getToday()} />
    </>
  );
}
