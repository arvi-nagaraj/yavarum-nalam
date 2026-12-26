"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { useSpeech } from "@/hooks/use-speech";
import { usePhrases } from "@/hooks/use-phrases";
import { LONGEST_QUESTION_LETTERS } from "@/shared/schemas/ask";

type AskBoxProps = {
  onAsk: (question: string, wasSpoken: boolean) => void;
  placeholder: string;
  isWaiting: boolean;
  /** Words to correct. To put new words in, give the box a new key. */
  startText?: string;
  /** For a box that opens on a tap, so typing can start at once. */
  hasFocus?: boolean;
};

/** Talk or type. The button is a microphone until someone types, and then it sends. */
export function AskBox(props: AskBoxProps) {
  const { ask, voice } = usePhrases();
  const { onAsk, placeholder, isWaiting, startText = "", hasFocus = false } = props;
  const [text, setText] = useState(startText);
  const speech = useSpeech((heardText) => {
    onAsk(heardText.slice(0, LONGEST_QUESTION_LETTERS), true);
  });
  const isTalking = speech.isRecording || speech.isHearing || speech.isAsking;
  const isTyped = text.trim() !== "" && !isTalking;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isTyped && !isWaiting) {
      onAsk(text.trim(), false);
      setText("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-start gap-2">
      <div className="flex w-full items-center gap-3">
        {isTalking ? (
          <div role="status" className="yn-type body-strong flex min-w-0 flex-1 items-center">
            {speech.status}
          </div>
        ) : (
          <input
            className="yn-type body min-w-0 flex-1"
            aria-label={ask.fieldLabel}
            placeholder={placeholder}
            value={text}
            maxLength={LONGEST_QUESTION_LETTERS}
            autoComplete="off"
            autoFocus={hasFocus}
            enterKeyHint="send"
            onChange={(event) => setText(event.target.value)}
          />
        )}
        {isTyped ? (
          <button type="submit" className="yn-ask yn-ask--box" aria-label={ask.send}>
            <Icon name="open" />
          </button>
        ) : (
          <button
            type="button"
            className="yn-ask yn-ask--box"
            aria-label={speech.isRecording ? voice.stop : voice.start}
            disabled={!speech.canTap || isWaiting}
            onClick={speech.startOrStop}
          >
            {speech.isHearing ? (
              <KolamMark isDrawing />
            ) : (
              <Icon name={speech.isRecording ? "stop" : "ask"} />
            )}
          </button>
        )}
      </div>
      {speech.isRecording && (
        <Button look="link" onClick={speech.cancel}>
          {voice.cancel}
        </Button>
      )}
      <div aria-live="polite">
        {speech.isTooQuiet && <p className="body">{voice.tooQuiet}</p>}
        {speech.problem && <p className="body-strong">{speech.problem}</p>}
      </div>
    </form>
  );
}
