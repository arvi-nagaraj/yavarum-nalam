"use client";

import { InviteRow } from "@/components/family/invite-row";
import { usePhrases } from "@/hooks/use-phrases";
import type { FamilyMember } from "@/server/family/get-family";

/** Everyone who hasn't joined, each with one button. Only the admin sees it. */
export function InviteList({ people }: { people: FamilyMember[] }) {
  const { family } = usePhrases();
  const waiting = people.filter(({ hasJoined }) => !hasJoined);

  return waiting.length > 0 ? (
    <section id="invites">
      <h2 className="body-strong yn-muted">{family.notHere}</h2>
      <ul>
        {waiting.map((person) => (
          <InviteRow key={person.id} person={person} />
        ))}
      </ul>
    </section>
  ) : null;
}
