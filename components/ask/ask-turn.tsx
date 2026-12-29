"use client";

import type { ReadAloud } from "@/hooks/use-read-aloud";
import { describeForListening } from "@/components/ask/describe-for-listening";
import { ListenButton } from "@/components/ask/listen-button";
import { AnswerView } from "@/components/ask/answer-view";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { Message } from "@/components/ui/message";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { usePhrases } from "@/hooks/use-phrases";
import { findEmergencyNumbers } from "@/shared/emergency";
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
  const { turn, isLast, readAloud, element, onAsk, onTryAgain, onChangeWords } = props;
  const { question, wasSpoken, state } = turn;
  const canChange = isLast && wasSpoken && state.step !== "waiting" && onChangeWords;
  const nextQuestions = isLast && state.step === "answered" ? listNextQuestions(state.answer) : [];

  return (
    <article ref={element} className="flex scroll-mt-5 flex-col gap-4">
      <div className="flex items-start gap-1">
        <h2 className="body yn-muted py-3 wrap-anywhere">{question}</h2>
        {canChange && (
          <button
            type="button"
            aria-label={ask.changeWords}
            onClick={onChangeWords}
            className={ROUND_BUTTON_CLASSES.plain}
          >
            <Icon name="change" size={20} />
          </button>
        )}
      </div>
      {state.step === "waiting" && (
        <p role="status" className="body yn-muted flex items-center gap-3">
          <KolamMark isDrawing size={40} />
          {ask.looking}
        </p>
      )}
      {state.step === "answered" && (
        <AnswerView answer={state.answer}>
          <ListenButton text={describeForListening(state.answer)} readAloud={readAloud} />
        </AnswerView>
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

function listNextQuestions(answer: AskAnswer) {
  return answer.kind === "answer" ? answer.nextQuestions : [];
}

type FailedAnswerProps = {
  state: Extract<TurnState, { step: "failed" }>;
  onTryAgain: () => void;
};

/** Nobody has read the question yet, so it may be urgent. Help comes before trying again. */
function FailedAnswer({ state, onTryAgain }: FailedAnswerProps) {
  const { answers, ask, emergency, menu, states } = usePhrases();
  const isLimit = state.code === "limit_reached";
  const [{ phoneNumber }] = findEmergencyNumbers(undefined).numbers;

  return (
    <Message
      title={isLimit ? ask.limitTitle : ask.failedTitle}
      text={isLimit ? ask.limitText : undefined}
    >
      <p className="body">
        {ask.helpText} {answers.emergencyTextNoState}
      </p>
      <div className="flex w-full max-w-phone-width flex-col gap-3">
        <a href={`tel:${phoneNumber}`} className="yn-btn yn-btn--wide fact">
          <Icon name="call" />
          {fill(emergency.callNumber, { phoneNumber })}
        </a>
        {!isLimit && (
          <Button look="second" isWide onClick={onTryAgain}>
            {states.tryAgain}
          </Button>
        )}
      </div>
      <ButtonLink look="link" icon="firstAid" href="/emergency">
        {menu.emergency}
      </ButtonLink>
      {!isLimit && state.requestId && (
        <p className="small yn-muted wrap-anywhere">
          {fill(states.requestId, { requestId: state.requestId })}
        </p>
      )}
    </Message>
  );
}
