import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MemberRow } from "@/components/family/member-row";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { ReadPage } from "@/components/ui/read-page";
import { getFamily } from "@/server/family/get-family";
import { phrases } from "@/shared/phrases/en";

const { family: words, menu, states, titles } = phrases;

export const metadata = { title: titles.family };

export default function FamilyPage() {
  return (
    <ReadPage>
      <h1 className="title">{titles.family}</h1>
      <Suspense fallback={<Message isWaiting title={states.loading} />}>
        <Members />
      </Suspense>
    </ReadPage>
  );
}

async function Members() {
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  return (
    <>
      <ul>
        {family.people.map((member) => (
          <MemberRow key={member.id} member={member} canInvite={family.me.isAdmin} />
        ))}
      </ul>
      <div className="yn-split">
        {/* A laptop has this in its side menu. */}
        <span className="laptop:hidden">
          <ButtonLink look="link" href="/settings">
            {menu.settings}
          </ButtonLink>
        </span>
        <ButtonLink look="link" href="/emergency">
          {words.emergency}
        </ButtonLink>
      </div>
      {family.me.isAdmin && (
        <div className="yn-foot">
          <ButtonLink look="second" isWide href="/setup?add=yes">
            {words.addMember}
          </ButtonLink>
        </div>
      )}
    </>
  );
}
