"use client";

import type { ReadAloud } from "@/hooks/use-read-aloud";
import { describeForListening } from "@/components/ask/describe-for-listening";
import { ListenButton } from "@/components/ask/listen-button";
import { AnswerView } from "@/components/ask/answer-view";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Message } from "@/components/ui/message";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { AskAnswer } from "@/shared/schemas/ask";
import type { Ref } from "react";

export type TurnState =
  | { step: "waiting" }
  | { step: "failed"; code: string; requestId: string | null }
  | { step: "answered"; answer: AskAnswer };

export type Turn = { question: string; wasSpoken: boolean; state: TurnState };

type AskTurnProps = {
  turn: Turn;
  isLast: boolean;
  /** Shown when the question wasn't about the records. */
  readyQuestions: string[];
  readAloud: ReadAloud;
  element?: Ref<HTMLElement>;
  onAsk: (question: string) => void;
  onTryAgain: () => void;
  /** Missing while the words are already being changed. */
  onChangeWords?: () => void;
};

/** One question and its answer. Only the last one offers something to tap. */
export function AskTurn(props: AskTurnProps) {
  const { ask } = usePhrases();
  const { turn, isLast, readyQuestions, readAloud, element, onAsk, onTryAgain, onChangeWords } =
    props;
  const { question, wasSpoken, state } = turn;
  const canChange = isLast && wasSpoken && state.step !== "waiting" && onChangeWords;
  const nextQuestions =
    isLast && state.step === "answered" ? findNextQuestions(state.answer, readyQuestions) : [];

  return (
    <article ref={element} className="flex scroll-mt-5 flex-col gap-5">
      <div className="flex flex-col items-end gap-1">
        <div className="yn-bubble yn-bubble--me">
          <h2 className="body wrap-anywhere">{question}</h2>
        </div>
        {canChange && (
          <button
            type="button"
            aria-label={ask.changeWords}
            onClick={onChangeWords}
            className={`${ROUND_BUTTON_CLASSES.plain} ${TIP_ON_LEFT}`}
          >
            <Icon name="change" />
          </button>
        )}
      </div>
      {state.step === "waiting" && <Message isWaiting title={ask.looking} />}
      {state.step === "answered" && (
        <>
          <AnswerView answer={state.answer} />
          <ListenButton text={describeForListening(state.answer)} readAloud={readAloud} />
        </>
      )}
      {state.step === "failed" && <FailedAnswer state={state} onTryAgain={onTryAgain} />}
      {nextQuestions.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {nextQuestions.map((nextQuestion) => (
            <Button key={nextQuestion} look="second" onClick={() => onAsk(nextQuestion)}>
              {nextQuestion}
            </Button>
          ))}
        </div>
      )}
    </article>
  );
}

function findNextQuestions(answer: AskAnswer, readyQuestions: string[]) {
  if (answer.kind !== "message") {
    return answer.nextQuestions;
  }

  return answer.isOffTopic ? readyQuestions : [];
}

type FailedAnswerProps = {
  state: Extract<TurnState, { step: "failed" }>;
  onTryAgain: () => void;
};

function FailedAnswer({ state, onTryAgain }: FailedAnswerProps) {
  const { ask, states } = usePhrases();
  const phrases = usePhrases();
  return (
    <>
      {state.code === "limit_reached" ? (
        <Message title={ask.limitTitle} text={ask.limitText} />
      ) : (
        <Message title={states.errorTitle} text={states.errorText}>
          {state.requestId && (
            <p className="small yn-muted">
              {fill(states.requestId, { requestId: state.requestId })}
            </p>
          )}
          <Button onClick={onTryAgain}>{states.tryAgain}</Button>
        </Message>
      )}
      {/* Without an answer, this is the way to an ambulance. */}
      <ButtonLink look="second" href="/emergency">
        {phrases.menu.emergency}
      </ButtonLink>
    </>
  );
}
