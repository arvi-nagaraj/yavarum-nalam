"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";
import { recordCall } from "@/server/calls/call-actions";
import { fill } from "@/shared/phrases/fill";

type LetterCallProps = { personId: string; name: string; phone: string | null };

/** The one call to make next. A laptop can't call, so there it saves that you did. */
export function LetterCall({ personId, name, phone }: LetterCallProps) {
  const { calls } = usePhrases();
  const [isSaving, startSaving] = useTransition();
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      {phone && (
        <a href={`tel:${phone}`} className="yn-btn yn-btn--wide body-strong laptop:hidden!">
          <Icon name="call" size={22} />
          {fill(calls.call, { name })}
        </a>
      )}
      <div className={phone ? "hidden laptop:block" : undefined}>
        <Button
          disabled={isSaving}
          onClick={() => startSaving(async () => setHasFailed(await recordCall(personId)))}
        >
          {isSaving ? <KolamMark isDrawing size={22} /> : <Icon name="done" size={22} />}
          {fill(calls.called, { name })}
        </Button>
      </div>
      {hasFailed && <p className="body-strong">{calls.failed}</p>}
    </div>
  );
}
