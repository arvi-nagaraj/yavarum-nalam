"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Icon, type IconName } from "@/components/ui/icon";
import { startFamily } from "@/server/family/family-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { LONGEST_NAME_LETTERS } from "@/shared/schemas/family";

export function StartFamilyForm({ suggestedName }: { suggestedName: string }) {
  const { setup, states } = usePhrases();
  const [problem, start, isStarting] = useActionState(startFamily, null);

  return (
    <form action={start} className="flex flex-1 flex-col gap-5">
      <div>
        <p className="body-strong">{setup.invitedTitle}</p>
        <p className="body yn-muted">{setup.invitedText}</p>
      </div>
      <Field
        label={setup.nameLabel}
        name="name"
        defaultValue={suggestedName}
        maxLength={LONGEST_NAME_LETTERS}
        required
      />
      <div className="flex flex-col gap-4 border-t border-line pt-5">
        <Fact icon="family" title={setup.familySeesTitle} text={setup.familySeesText} />
        <Fact icon="ask" title={setup.sarvamTitle} text={setup.sarvamText} />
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
      </div>
    </form>
  );
}

type FactProps = { icon: IconName; title: string; text: string };

/** Something to know before starting, so it comes before the button. */
function Fact({ icon, title, text }: FactProps) {
  return (
    <div className="flex items-start gap-4">
      <Icon name={icon} />
      <div>
        <p className="body-strong">{title}</p>
        <p className="body yn-muted">{text}</p>
      </div>
    </div>
  );
}
