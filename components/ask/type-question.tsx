import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { phrases } from "@/shared/phrases/en";
import { LONGEST_QUESTION_LETTERS } from "@/shared/schemas/ask";
import type { SubmitEvent } from "react";

const { ask } = phrases;

type TypeQuestionProps = {
  label: string;
  text: string;
  isWaiting: boolean;
  onChange: (text: string) => void;
  onAsk: () => void;
  onTalkInstead: () => void;
};

export function TypeQuestion(props: TypeQuestionProps) {
  const { label, text, isWaiting, onChange, onAsk, onTalkInstead } = props;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    // The button stays enabled while waiting, so a keyboard user keeps their place.
    if (text.trim() && !isWaiting) {
      onAsk();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-center gap-3">
      <div className="flex w-full items-end gap-3">
        <div className="min-w-0 flex-1">
          {/* This opens on a tap, so the field takes over from the button that was tapped. */}
          <Field
            label={label}
            value={text}
            maxLength={LONGEST_QUESTION_LETTERS}
            required
            autoFocus
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
        <Button type="submit">{ask.send}</Button>
      </div>
      <Button look="link" onClick={onTalkInstead}>
        {ask.talkInstead}
      </Button>
    </form>
  );
}
