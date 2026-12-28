"use client";

import { useState, type SubmitEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { ICON_TIP, TIP_ON_LEFT } from "@/components/ui/round-button";
import { useSpeech } from "@/hooks/use-speech";
import { usePhrases } from "@/hooks/use-phrases";
import { LONGEST_QUESTION_LETTERS } from "@/shared/schemas/ask";

const BUTTON_CLASSES = `yn-ask yn-ask--box relative isolate ${ICON_TIP} ${TIP_ON_LEFT}`;
/** Stays inside the gap between the button and the box. */
const LARGEST_RING_GROWTH = 0.25;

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
          <div className="yn-type body-strong flex min-w-0 flex-1 items-center justify-between gap-2">
            {/* A small phone has no room for both, and the seconds matter more by then. */}
            <span role="status" className={speech.secondsLeft ? "sr-only" : undefined}>
              {speech.status}
            </span>
            {speech.secondsLeft && <span aria-hidden="true">{speech.secondsLeft}</span>}
            {/* Inside the box, so it can be seen on any colour and nothing moves. */}
            {speech.isRecording && (
              <button
                type="button"
                aria-label={voice.cancel}
                // The same colour as the words beside it, which suits the white box in dark mode too.
                className={`-my-2 -mr-4 flex size-(--tap-min) flex-none cursor-pointer items-center justify-center rounded-pill border-0 bg-transparent p-0 text-inherit ${ICON_TIP} ${TIP_ON_LEFT}`}
                onClick={speech.cancel}
              >
                <Icon name="close" />
              </button>
            )}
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
          <button type="submit" className={BUTTON_CLASSES} aria-label={ask.send}>
            <Icon name="send" />
          </button>
        ) : (
          <button
            type="button"
            className={BUTTON_CLASSES}
            aria-label={speech.isRecording ? voice.stop : voice.start}
            disabled={!speech.isReady || isWaiting}
            aria-disabled={speech.isBusy}
            onClick={speech.startOrStop}
          >
            {speech.isRecording && <VoiceRing level={speech.levels.at(-1) ?? 0} />}
            {speech.isHearing ? (
              <KolamMark isDrawing />
            ) : (
              <Icon name={speech.isRecording ? "stop" : "ask"} />
            )}
          </button>
        )}
      </div>
      <div aria-live="polite">
        {speech.isTooQuiet && <p className="body">{voice.tooQuiet}</p>}
        {speech.problem && <p className="body-strong">{speech.problem}</p>}
        <p className="sr-only">{speech.timeWarning}</p>
      </div>
    </form>
  );
}

/** Grows with the voice and is still in silence, so people see that they are heard. */
function VoiceRing({ level }: { level: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 -z-1 rounded-pill bg-ask opacity-35 transition-transform duration-100 ease-linear motion-reduce:hidden"
      style={{ transform: `scale(${1 + Math.min(1, level * 2) * LARGEST_RING_GROWTH})` }}
    />
  );
}
