"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { useIsLaptop } from "@/hooks/use-is-laptop";
import { usePhrases } from "@/hooks/use-phrases";
import { createInvite } from "@/server/family/family-actions";
import { fill } from "@/shared/phrases/fill";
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

function InviteRow({ person }: { person: FamilyMember }) {
  const { family, states } = usePhrases();
  const isLaptop = useIsLaptop();
  // The link is known only here and only once, because the database keeps just its hash.
  const [link, setLink] = useState<string | null>(null);
  const [copying, setCopying] = useState<Copying>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isMaking, startMaking] = useTransition();

  function invite() {
    setHasFailed(false);
    setCopying(null);
    startMaking(async () => {
      const path = await createInvite(person.id);
      const newLink = path && `${window.location.origin}${path}`;
      setLink(newLink);
      setHasFailed(newLink === null);

      if (!newLink) {
        return;
      }

      if (!isLaptop && canShare()) {
        await shareLink(fill(family.message, { link: newLink }));
      } else {
        setCopying(await copyLink(newLink));
      }
    });
  }

  return (
    <li className="border-b border-line py-3 last:border-b-0">
      <div className="yn-split">
        <div className="min-w-0">
          <p className="body-strong wrap-anywhere">{person.name}</p>
          {person.hasLiveInvite && !link && <p className="body yn-muted">{family.linkReady}</p>}
        </div>
        <span className="flex-none">
          <Button
            look="second"
            disabled={isMaking}
            aria-label={`${person.hasLiveInvite ? family.newLink : family.invite}, ${person.name}`}
            onClick={invite}
          >
            {person.hasLiveInvite ? family.newLink : family.invite}
          </Button>
        </span>
      </div>
      {link && (
        <NewLink
          link={link}
          name={person.name}
          isLaptop={isLaptop}
          copying={copying}
          onCopy={() => void copyLink(link).then(setCopying)}
        />
      )}
      {hasFailed && (
        <p role="alert" className="body-strong pt-2">
          {states.errorTitle}. {states.errorText}
        </p>
      )}
    </li>
  );
}

type Copying = "done" | "blocked" | null;

type NewLinkProps = {
  link: string;
  name: string;
  isLaptop: boolean;
  copying: Copying;
  onCopy: () => void;
};

/** Sends the link again, because some phones allow sharing only right after a tap. */
function NewLink({ link, name, isLaptop, copying, onCopy }: NewLinkProps) {
  const { family } = usePhrases();

  return (
    <div className="flex flex-col gap-3 pt-3">
      <div className="flex items-center gap-4">
        {canShare() && !isLaptop && (
          <IconButton
            icon="share"
            look="main"
            label={family.share}
            onClick={() => void shareLink(fill(family.message, { link }))}
          />
        )}
        <IconButton
          icon={copying === "done" ? "done" : "copy"}
          look={canShare() && !isLaptop ? "second" : "main"}
          label={copying === "done" ? family.copied : family.copy}
          onClick={onCopy}
        />
        <p role="status" className="body yn-muted">
          {copying === "done" && `${family.copied}. `}
          {family.linkText}
        </p>
      </div>
      {copying === "blocked" && (
        <Field
          label={fill(family.linkLabel, { name })}
          value={link}
          readOnly
          onFocus={(event) => event.target.select()}
        />
      )}
    </div>
  );
}

function canShare() {
  return typeof navigator.share === "function";
}

/** If copying isn't allowed, the link is shown to copy by hand. */
function copyLink(link: string): Promise<Copying> {
  return navigator.clipboard.writeText(link).then(
    () => "done",
    () => "blocked",
  );
}

/** Closing the share menu counts as an error, and needs no message. */
function shareLink(text: string) {
  return navigator.share({ text }).catch(() => {});
}
