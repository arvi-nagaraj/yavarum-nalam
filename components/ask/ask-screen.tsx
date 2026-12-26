"use client";

import { useEffect, useRef, useState } from "react";
import { AnswerView } from "@/components/ask/answer-view";
import { sendQuestion } from "@/components/ask/send-question";
import { TypeQuestion } from "@/components/ask/type-question";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { VoiceRecorder } from "@/components/voice/voice-recorder";
import { buildEmergencyAnswer } from "@/shared/emergency-answer";
import { hasEmergencyWords } from "@/shared/emergency-words";
import { phrases } from "@/shared/phrases/en";
import type { AskAnswer, PreviousAnswer } from "@/shared/schemas/ask";

const { ask, states } = phrases;

type AskState =
  | { step: "empty" }
  | { step: "waiting" }
  | { step: "failed"; code: string; requestId: string | null }
  | { step: "answered"; answer: AskAnswer };

type AskScreenProps = { firstQuestion: string; exampleName: string | null };

/** "exampleName" is someone in this family, so the example is a question they could really ask. */
export function AskScreen({ firstQuestion, exampleName }: AskScreenProps) {
  const [isTyping, setIsTyping] = useState(false);
  const [wasSpoken, setWasSpoken] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [question, setQuestion] = useState(firstQuestion);
  const [previous, setPrevious] = useState<PreviousAnswer>();
  const [state, setState] = useState<AskState>({
    step: firstQuestion ? "waiting" : "empty",
  });
  const hasAskedFirst = useRef(false);

  useEffect(() => {
    // React may run this twice, and each question uses some of the day's limit.
    if (firstQuestion && !hasAskedFirst.current) {
      hasAskedFirst.current = true;
      void askQuestion(firstQuestion);
    }
  });

  // The numbers show at once and stay above the answer, unless the answer is the numbers.
  const isAnsweredWithNumbers =
    state.step === "answered" &&
    state.answer.kind === "message" &&
    state.answer.phoneNumbers.length > 0;
  const showsEmergencyFirst = hasEmergencyWords(question) && !isAnsweredWithNumbers;

  async function askQuestion(nextQuestion: string) {
    setQuestion(nextQuestion);
    setState({ step: "waiting" });

    const result = await sendQuestion(nextQuestion, previous);

    if ("answer" in result) {
      // Keeps a next question that was typed while this one was being answered.
      setTypedText((currentText) => (currentText.trim() === nextQuestion ? "" : currentText));
      setState({ step: "answered", answer: result.answer });

      // A message shows nothing saved, so "that tablet" still means the ones before it.
      if (result.answer.kind !== "message") {
        const { answer } = result;
        const rows = answer.kind === "medicines" ? answer.medicines : answer.results;
        setPrevious({ personId: answer.personId, rowIds: rows.map(({ id }) => id) });
      }
    } else {
      setState({ step: "failed", ...result });
    }
  }

  function askTyped() {
    setWasSpoken(false);
    void askQuestion(typedText.trim());
  }

  function askSpoken(heardText: string) {
    setWasSpoken(true);
    void askQuestion(heardText);
  }

  function changeWords() {
    setTypedText(question);
    setIsTyping(true);
  }

  return (
    <>
      {question ? (
        <Header label={ask.youAsked} title={ask.quote(question)} />
      ) : (
        <Header title={ask.title} />
      )}
      <div className="flex flex-1 flex-col gap-6 px-5 pt-5 pb-7 laptop:px-7 laptop:pt-6">
        {wasSpoken && !isTyping && state.step !== "waiting" && (
          <div>
            <Button look="link" onClick={changeWords}>
              {ask.changeWords}
            </Button>
          </div>
        )}
        {!question && exampleName && (
          <div className="flex flex-col gap-1">
            <p className="small yn-muted">{ask.youCouldSay}</p>
            <p className="voice">{ask.example(exampleName)}</p>
          </div>
        )}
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
        <div className="mt-auto">
          {isTyping ? (
            <TypeQuestion
              label={question ? ask.fieldLabelAgain : ask.fieldLabel}
              text={typedText}
              isWaiting={state.step === "waiting"}
              onChange={setTypedText}
              onAsk={askTyped}
              onTalkInstead={() => setIsTyping(false)}
            />
          ) : (
            state.step !== "waiting" && (
              <VoiceRecorder onHeard={askSpoken} onTypeInstead={() => setIsTyping(true)} />
            )
          )}
        </div>
      </div>
    </>
  );
}
