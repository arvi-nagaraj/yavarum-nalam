"use client";

import { useState, type SubmitEvent } from "react";
import { AnswerView } from "@/components/ask/answer-view";
import { sendQuestion } from "@/components/ask/send-question";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import { hasEmergencyWords } from "@/shared/emergency-words";
import { phrases } from "@/shared/phrases/en";
import { LONGEST_QUESTION_LETTERS, type AskAnswer } from "@/shared/schemas/ask";

const { ask, states } = phrases;

type AskState =
  | { step: "empty" }
  | { step: "waiting" }
  | { step: "failed"; code: string; requestId: string | null }
  | { step: "answered"; answer: AskAnswer };

export function AskScreen() {
  const [typedText, setTypedText] = useState("");
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<AskState>({ step: "empty" });

  // The numbers show at once and stay above the answer, unless the answer is the numbers.
  const isAnsweredWithNumbers =
    state.step === "answered" &&
    state.answer.kind === "message" &&
    state.answer.phoneNumbers.length > 0;
  const showsEmergencyFirst = hasEmergencyWords(question) && !isAnsweredWithNumbers;

  async function askQuestion(nextQuestion: string) {
    setQuestion(nextQuestion);
    setState({ step: "waiting" });

    const result = await sendQuestion(nextQuestion);

    if ("answer" in result) {
      // Keeps a next question that was typed while this one was being answered.
      setTypedText((currentText) => (currentText.trim() === nextQuestion ? "" : currentText));
      setState({ step: "answered", answer: result.answer });
    } else {
      setState({ step: "failed", ...result });
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    // The button stays enabled while waiting, so a keyboard user keeps their place.
    if (typedText.trim() && state.step !== "waiting") {
      void askQuestion(typedText.trim());
    }
  }

  return (
    <>
      {question ? (
        <Header label={ask.youAsked} title={ask.quote(question)} />
      ) : (
        <Header title={ask.title} />
      )}
      <div className="flex flex-1 flex-col gap-6 px-5 pt-5 pb-7 laptop:px-7 laptop:pt-6">
        <div aria-live="polite" className="grid gap-6">
          {showsEmergencyFirst && <AnswerView answer={buildEmergencyAnswer()} />}
          {state.step === "waiting" && <Message isWaiting title={ask.looking} />}
          {state.step === "answered" && <AnswerView answer={state.answer} />}
          {state.step === "failed" && state.code === "limit_reached" && (
            <Message title={ask.limitTitle} text={ask.limitText} />
          )}
          {state.step === "failed" && state.code !== "limit_reached" && (
            <Message title={states.errorTitle} text={states.errorText}>
              {state.requestId && (
                <p className="small yn-muted">{states.requestId(state.requestId)}</p>
              )}
              <Button onClick={() => void askQuestion(question)}>{states.tryAgain}</Button>
            </Message>
          )}
        </div>
        <form onSubmit={handleSubmit} className="mt-auto flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <Field
              label={question ? ask.fieldLabelAgain : ask.fieldLabel}
              value={typedText}
              maxLength={LONGEST_QUESTION_LETTERS}
              required
              onChange={(event) => setTypedText(event.target.value)}
            />
          </div>
          <Button type="submit">{ask.send}</Button>
        </form>
      </div>
    </>
  );
}
