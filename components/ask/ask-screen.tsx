"use client";

import { useEffect, useRef, useState } from "react";
import { AnswerView } from "@/components/ask/answer-view";
import { AskBox } from "@/components/ask/ask-box";
import { sendQuestion } from "@/components/ask/send-question";
import { Button, ButtonLink } from "@/components/ui/button";
import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { VoiceRecorder } from "@/components/voice/voice-recorder";
import { phrases } from "@/shared/phrases/en";
import type { AskAnswer, PreviousAnswer } from "@/shared/schemas/ask";

const { ask, states } = phrases;

type AskState =
  | { step: "empty" }
  | { step: "waiting" }
  | { step: "failed"; code: string; requestId: string | null }
  | { step: "answered"; answer: AskAnswer };

type AskScreenProps = {
  firstQuestion: string;
  isFirstSpoken: boolean;
  exampleName: string | null;
};

/** "exampleName" is someone in this family, so the example is a question they could really ask. */
export function AskScreen({ firstQuestion, isFirstSpoken, exampleName }: AskScreenProps) {
  const [isTyping, setIsTyping] = useState(false);
  const [wasSpoken, setWasSpoken] = useState(isFirstSpoken);
  const [wordsToChange, setWordsToChange] = useState("");
  const [question, setQuestion] = useState(firstQuestion);
  const [previous, setPrevious] = useState<PreviousAnswer>();
  const [state, setState] = useState<AskState>({
    step: firstQuestion ? "waiting" : "empty",
  });
  const [isAskingAgain, setIsAskingAgain] = useState(false);
  const hasAskedFirst = useRef(false);

  useEffect(() => {
    // React may run this twice, and each question uses some of the day's limit.
    if (firstQuestion && !hasAskedFirst.current) {
      hasAskedFirst.current = true;
      void askQuestion(firstQuestion);
    }
  });

  async function askQuestion(nextQuestion: string) {
    setQuestion(nextQuestion);
    setState({ step: "waiting" });
    setIsAskingAgain(false);

    const result = await sendQuestion(nextQuestion, previous);

    if ("answer" in result) {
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

  // In an emergency the call button must be the only big thing on the screen.
  const isEmergency =
    state.step === "answered" &&
    state.answer.kind === "message" &&
    state.answer.phoneNumbers.length > 0;
  const isOnlyCalling = isEmergency && !isAskingAgain && !isTyping;

  function askNext(nextQuestion: string, isSpoken: boolean) {
    setWasSpoken(isSpoken);
    setIsTyping(false);
    setWordsToChange("");
    void askQuestion(nextQuestion);
  }

  function changeWords() {
    setWordsToChange(question);
    setIsTyping(true);
  }

  return (
    <>
      {question ? <Header title={ask.quote(question)} /> : <Header title={ask.title} />}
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
            <p className="body-strong yn-muted">{ask.youCouldSay}</p>
            <p className="body">{ask.example(exampleName)}</p>
          </div>
        )}
        <div aria-live="polite" className="grid gap-6">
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
          {state.step === "failed" && (
            // Without an answer, this is the way to an ambulance.
            <ButtonLink look="second" href="/emergency">
              {phrases.family.emergency}
            </ButtonLink>
          )}
        </div>
        <div className="mt-auto w-full max-w-read-width">
          {isOnlyCalling && (
            <Button look="link" onClick={() => setIsAskingAgain(true)}>
              {ask.askAgain}
            </Button>
          )}
          {!isOnlyCalling && (question || isTyping) && (
            <AskBox
              key={wordsToChange}
              onAsk={askNext}
              placeholder={question ? ask.askAgain : ask.talkOrType}
              isWaiting={state.step === "waiting"}
              startText={wordsToChange}
              hasFocus={isTyping}
            />
          )}
          {!question && !isTyping && (
            <VoiceRecorder
              onHeard={(heardText) => askNext(heardText, true)}
              onTypeInstead={() => setIsTyping(true)}
            />
          )}
        </div>
      </div>
    </>
  );
}
