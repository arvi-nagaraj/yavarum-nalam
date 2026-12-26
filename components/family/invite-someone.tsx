"use client";

import type { Phrases } from "@/shared/phrases/phrases";
import { useState, useTransition } from "react";
import { InviteLink } from "@/components/family/invite-link";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { createInvite } from "@/server/family/family-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { FamilyMember } from "@/server/family/get-family";

/** One place to invite anyone, and to see who has joined. Only the admin sees it. */
export function InviteSomeone({ people }: { people: FamilyMember[] }) {
  const { check, family, states } = usePhrases();
  const [personId, setPersonId] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isMaking, startMaking] = useTransition();
  const person = people.find(({ id }) => id === personId);

  function choose(id: string) {
    setPersonId(id);
    setLink(null);
    setHasFailed(false);
  }

  function makeLink() {
    setHasFailed(false);
    startMaking(async () => {
      const path = await createInvite(personId);
      setLink(path && `${window.location.origin}${path}`);
      setHasFailed(path === null);
    });
  }

  return (
    <section className="flex max-w-read-width flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-[14em]">
          <SelectField
            label={family.inviteTitle}
            value={personId}
            disabled={isMaking}
            onChange={(event) => choose(event.target.value)}
          >
            <option value="" disabled>
              {check.choose}
            </option>
            {people.map((member) => (
              <option key={member.id} value={member.id}>
                {describeInvite(member, family)}
              </option>
            ))}
          </SelectField>
        </div>
        <Button look="second" disabled={!person || isMaking} onClick={makeLink}>
          {isMaking ? family.makingLink : family.makeLink}
        </Button>
      </div>
      <div aria-live="polite">
        {person?.hasLiveInvite && !link && <p className="body">{family.newLinkWarning}</p>}
      </div>
      {link && person && <InviteLink key={link} link={link} name={person.name} />}
      {hasFailed && (
        <p role="alert" className="body-strong">
          {states.errorTitle}. {states.errorText}
        </p>
      )}
    </section>
  );
}

function describeInvite(
  { name, hasJoined, hasLiveInvite }: FamilyMember,
  family: Phrases["family"],
) {
  if (hasJoined) {
    return fill(family.hasJoined, { name });
  }

  return hasLiveInvite ? fill(family.hasInvite, { name }) : name;
}
