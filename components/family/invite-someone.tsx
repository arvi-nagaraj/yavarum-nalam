"use client";

import { useState, useTransition } from "react";
import { InviteLink } from "@/components/family/invite-link";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { createInvite } from "@/server/family/family-actions";
import { phrases } from "@/shared/phrases/en";
import type { FamilyMember } from "@/server/family/get-family";

const { check, family, states } = phrases;

/** One place to invite anyone, and to see who has joined. Only the admin sees it. */
export function InviteSomeone({ people }: { people: FamilyMember[] }) {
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
      <h2 className="fact">{family.inviteTitle}</h2>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <SelectField
            label={family.inviteWho}
            value={personId}
            disabled={isMaking}
            onChange={(event) => choose(event.target.value)}
          >
            <option value="" disabled>
              {check.choose}
            </option>
            {people.map((member) => (
              <option key={member.id} value={member.id}>
                {describeInvite(member)}
              </option>
            ))}
          </SelectField>
        </div>
        <Button look="second" disabled={!person || isMaking} onClick={makeLink}>
          {isMaking ? family.makingLink : family.makeLink}
        </Button>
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

function describeInvite({ name, hasJoined, hasLiveInvite }: FamilyMember) {
  if (hasJoined) {
    return family.hasJoined(name);
  }

  return hasLiveInvite ? family.hasInvite(name) : name;
}
