"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { startFamily } from "@/server/family/family-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { LONGEST_NAME_LETTERS } from "@/shared/schemas/family";

export function StartFamilyForm({ suggestedName }: { suggestedName: string }) {
  const { setup, states } = usePhrases();
  const [problem, start, isStarting] = useActionState(startFamily, null);

  return (
    <form action={start} className="flex flex-1 flex-col gap-5">
      <Field
        label={setup.nameLabel}
        name="name"
        defaultValue={suggestedName}
        maxLength={LONGEST_NAME_LETTERS}
        required
      />
      <div>
        <p className="body-strong">{setup.invitedTitle}</p>
        <p className="body yn-muted">{setup.invitedText}</p>
      </div>
      <div className="yn-foot">
        {problem && (
          <p role="alert" className="body-strong">
            {states.errorTitle}. {states.errorText}
          </p>
        )}
        <Button type="submit" isWide disabled={isStarting}>
          {setup.start}
        </Button>
        <div className="small yn-muted yn-center">
          <p>{setup.everyoneSees}</p>
          <p>{setup.usesSarvam}</p>
        </div>
      </div>
    </form>
  );
}
