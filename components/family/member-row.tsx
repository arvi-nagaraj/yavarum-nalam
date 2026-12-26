"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { InviteLink } from "@/components/family/invite-link";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { createInvite } from "@/server/family/family-actions";
import { phrases } from "@/shared/phrases/en";
import type { FamilyMember } from "@/server/family/get-family";

const { family, states } = phrases;

export function MemberRow({ member, canInvite }: { member: FamilyMember; canInvite: boolean }) {
  const [link, setLink] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isMaking, startMaking] = useTransition();
  const hasHadLink = member.hasJoined || member.hasLiveInvite;

  function makeLink() {
    setHasFailed(false);
    startMaking(async () => {
      const path = await createInvite(member.id);
      setLink(path && `${window.location.origin}${path}`);
      setHasFailed(path === null);
    });
  }

  return (
    <li className="border-0 border-b border-solid border-line py-3 last:border-b-0">
      <div className="yn-split relative min-h-tap-main">
        <div className="min-w-0 flex-1">
          <Link
            href={`/people/${member.id}/medicines`}
            className="fact text-ink no-underline wrap-anywhere after:absolute after:inset-0"
          >
            {member.name}
          </Link>
          <p className="body yn-muted">{getStatus(member)}</p>
        </div>
        {canInvite && !member.isMe && !link && (
          // Above the link, which covers the whole row.
          <span className="relative z-1">
            <Button look="link" disabled={isMaking} onClick={makeLink}>
              {isMaking && family.makingLink}
              {!isMaking && (hasHadLink ? family.sendNewInvite : family.sendInvite)}
              <span className="sr-only"> ({member.name})</span>
            </Button>
          </span>
        )}
        <span className="flex-none text-action">
          <Icon name="open" />
        </span>
      </div>
      {link && <InviteLink link={link} name={member.name} />}
      {hasFailed && (
        <p role="alert" className="body-strong">
          {states.errorTitle}. {states.errorText}
        </p>
      )}
    </li>
  );
}

function getStatus(member: FamilyMember) {
  if (member.isMe) {
    return family.you;
  }

  if (member.hasJoined) {
    return family.joined;
  }

  return member.hasLiveInvite ? family.inviteSent : family.notJoined;
}
