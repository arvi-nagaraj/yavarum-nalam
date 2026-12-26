import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { InviteSomeone } from "@/components/family/invite-someone";
import { PersonCard } from "@/components/family/person-card";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Loading } from "@/components/ui/loading";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { getFamily } from "@/server/family/get-family";
import { getPapers } from "@/server/papers/get-papers";
import { formatDate, getToday } from "@/shared/format-date";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("family");

export default async function FamilyPage() {
  const { titles } = await getPhrases();
  return (
    <div className="flex w-full max-w-page flex-1 flex-col gap-5 px-5 pt-7 pb-5 laptop:px-7">
      <div className="yn-split min-h-tap-main flex-wrap">
        <h1 className="title">{titles.family}</h1>
        <Suspense>
          <AddPerson />
        </Suspense>
      </div>
      <Suspense fallback={<Loading />}>
        <People />
      </Suspense>
    </div>
  );
}

async function AddPerson() {
  const { family: words } = await getPhrases();
  const family = await getFamily();

  return family?.me.isAdmin ? (
    <Link
      href="/setup?add=yes"
      aria-label={words.addMember}
      className={`${ROUND_BUTTON_CLASSES.second} ${TIP_ON_LEFT}`}
    >
      <Icon name="addPerson" />
    </Link>
  ) : null;
}

async function People() {
  const phrases = await getPhrases();
  const { menu } = phrases;
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const { saved } = await getPapers();
  const today = getToday();
  const others = family.people.filter(({ isMe }) => !isMe);

  return (
    <>
      <ul className="yn-people">
        {family.people.map((person) => {
          // Papers come newest first.
          const date = saved.find((paper) => paper.person_id === person.id)?.document_date;

          return (
            <PersonCard
              key={person.id}
              person={person}
              lastPaper={date ? formatDate(date, today, phrases.language) : null}
            />
          );
        })}
      </ul>
      {family.me.isAdmin && others.length > 0 && (
        <div className="pt-5">
          <InviteSomeone people={others} />
        </div>
      )}
      {/* A laptop has these in its side menu. */}
      <div className="mt-auto flex justify-between pt-5 laptop:hidden">
        <Link href="/settings" aria-label={menu.settings} className={ROUND_BUTTON_CLASSES.plain}>
          <Icon name="settings" />
        </Link>
        <ButtonLink look="link" icon="firstAid" href="/emergency">
          {menu.emergency}
        </ButtonLink>
      </div>
    </>
  );
}
