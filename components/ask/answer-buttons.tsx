"use client";

import { useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { usePhrases } from "@/hooks/use-phrases";
import { recordCall } from "@/server/calls/call-actions";
import { fill } from "@/shared/phrases/fill";
import type { AnswerButton } from "@/shared/schemas/ask";

/** The next step Sarvam's answer leads to, such as calling the doctor. */
export function AnswerButtons({ buttons }: { buttons: AnswerButton[] }) {
  return (
    <div className="flex flex-wrap gap-3">
      {buttons.map((button) => (
        <OneButton key={button.kind} button={button} />
      ))}
    </div>
  );
}

function OneButton({ button }: { button: AnswerButton }) {
  const { calls, menu, papers, settings } = usePhrases();

  switch (button.kind) {
    case "call":
      return (
        <a href={`tel:${button.phone}`} className="yn-btn body-strong">
          <Icon name="call" size={22} />
          {fill(calls.call, { name: button.name })}
        </a>
      );
    case "note_a_call":
      return <NoteCall personId={button.personId} name={button.name} />;
    case "add_document":
      return (
        <ButtonLink icon="add" href={`/people/${button.personId}/records`}>
          {papers.addTitle}
        </ButtonLink>
      );
    case "set_reminder":
      return (
        <ButtonLink icon="later" href="/settings">
          {calls.remindTitle}
        </ButtonLink>
      );
    case "change_language":
      return (
        <ButtonLink icon="settings" href="/settings">
          {settings.language}
        </ButtonLink>
      );
    case "emergency_numbers":
      return (
        <ButtonLink look="second" icon="firstAid" href="/emergency">
          {menu.emergency}
        </ButtonLink>
      );
  }
}

/** A note belongs to a call, so the call is saved first. The next page can undo it. */
function NoteCall({ personId, name }: { personId: string; name: string }) {
  const { calls } = usePhrases();
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, startSaving] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <Button
        icon="done"
        disabled={isSaving}
        onClick={() => startSaving(async () => setHasFailed(await recordCall(personId)))}
      >
        {fill(calls.called, { name })}
      </Button>
      {hasFailed && <p className="body-strong">{calls.failed}</p>}
    </div>
  );
}
