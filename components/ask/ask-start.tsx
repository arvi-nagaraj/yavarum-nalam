"use client";

import { AskBox } from "@/components/ask/ask-box";
import { ReadyQuestions } from "@/components/ask/ready-questions";
import { VoiceRecorder } from "@/components/voice/voice-recorder";
import { usePhrases } from "@/hooks/use-phrases";

type AskStartProps = {
  isTyping: boolean;
  /** Words from a link, to look at before asking. */
  startText: string;
  readyQuestions: string[] | null;
  onAsk: (question: string, wasSpoken?: boolean) => void;
  onTypeInstead: () => void;
};

/** Ask before the first question: talk, type, or tap a question. */
export function AskStart(props: AskStartProps) {
  const { isTyping, startText, readyQuestions, onAsk, onTypeInstead } = props;
  const { ask } = usePhrases();
  const ready = <ReadyQuestions questions={readyQuestions} onAsk={onAsk} />;

  return (
    <div className="m-auto flex w-full max-w-read-width flex-col items-center gap-6 text-center">
      <div className="yn-group">
        <h1 className="title">{ask.title}</h1>
        <p className="body yn-muted">{ask.introduction}</p>
      </div>
      {isTyping ? (
        <>
          <div className="w-full text-left">
            <AskBox
              key={startText}
              onAsk={onAsk}
              placeholder={ask.talkOrType}
              isWaiting={false}
              startText={startText}
              hasFocus
            />
          </div>
          {ready}
        </>
      ) : (
        <VoiceRecorder
          onHeard={(heardText) => onAsk(heardText, true)}
          onTypeInstead={onTypeInstead}
        >
          <div className="pt-4">{ready}</div>
        </VoiceRecorder>
      )}
    </div>
  );
}
