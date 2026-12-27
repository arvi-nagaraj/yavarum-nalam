"use client";

import { describeForListening } from "@/components/ask/describe-for-listening";
import { useReadAloud } from "@/hooks/use-read-aloud";
import { useEffect, useRef, useState } from "react";
import { AskBox } from "@/components/ask/ask-box";
import { AskTurn, type Turn, type TurnState } from "@/components/ask/ask-turn";
import { sendQuestion } from "@/components/ask/send-question";
import { takeMark } from "@/components/ask/question-from-home";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/ui/header";
import { VoiceRecorder } from "@/components/voice/voice-recorder";
import { usePhrases } from "@/hooks/use-phrases";
import type { ListAnswer, PreviousAnswer } from "@/shared/schemas/ask";

/** Equal room above and below. A short phone still keeps enough above for the sound bars. */
const MIDDLE_OF_PAGE =
  "flex flex-1 flex-col before:min-h-5 before:flex-1 before:content-[''] after:flex-1 after:content-['']";

type AskScreenProps = {
  firstQuestion: string;
  isFirstSpoken: boolean;
  /** From what this family has saved, so each one has an answer. */
  readyQuestions: string[];
};

export function AskScreen({ firstQuestion, isFirstSpoken, readyQuestions }: AskScreenProps) {
  const { ask } = usePhrases();
  const [turns, setTurns] = useState<Turn[]>(() =>
    firstQuestion ? [createTurn(firstQuestion, isFirstSpoken)] : [],
  );
  const [isTyping, setIsTyping] = useState(false);
  const [wordsToChange, setWordsToChange] = useState("");
  const [isAskingAgain, setIsAskingAgain] = useState(false);
  const readAloud = useReadAloud();
  const hasAskedFirst = useRef(false);
  const lastTurnElement = useRef<HTMLElement>(null);

  const lastTurn = turns.at(-1);
  const lastState = lastTurn?.state;
  const isWaiting = lastState?.step === "waiting";
  const hasEarlierTurns = turns.length > 1;

  // Runs again when the answer arrives, because only then is there enough below to scroll to.
  useEffect(() => {
    if (hasEarlierTurns) {
      lastTurnElement.current?.scrollIntoView({ block: "start" });
    }
  }, [hasEarlierTurns, lastState]);

  async function askQuestion(question: string, wasSpoken: boolean, earlierTurns: Turn[]) {
    const turn = createTurn(question, wasSpoken);
    readAloud.stop();
    setTurns([...earlierTurns, turn]);
    setIsTyping(false);
    setWordsToChange("");
    setIsAskingAgain(false);

    const result = await sendQuestion(question, findPreviousAnswer(earlierTurns));
    const state: TurnState =
      "answer" in result
        ? { step: "answered", answer: result.answer }
        : { step: "failed", ...result };

    setTurns([...earlierTurns, { ...turn, state }]);

    // Someone who talks gets a spoken answer. Someone who types may be in a quiet place.
    if (wasSpoken && state.step === "answered") {
      void readAloud.start(describeForListening(state.answer));
    }
  }

  /** A link from outside only fills the box, so nobody asks something without a tap. */
  function openFirstQuestion() {
    if (takeMark(firstQuestion)) {
      void askQuestion(firstQuestion, isFirstSpoken, []);
      return;
    }

    setTurns([]);
    setWordsToChange(firstQuestion);
    setIsTyping(true);
  }

  useEffect(() => {
    // React may run this twice, and each question uses some of the day's limit.
    if (firstQuestion && !hasAskedFirst.current) {
      hasAskedFirst.current = true;
      openFirstQuestion();
    }
  });

  function askNext(question: string, wasSpoken = false) {
    // Corrected words take the place of the misheard ones.
    void askQuestion(question, wasSpoken, wordsToChange ? turns.slice(0, -1) : turns);
  }

  function changeWords() {
    setWordsToChange(lastTurn?.question ?? "");
    setIsTyping(true);
  }

  // In an emergency the call button must be the only big thing to tap.
  const isEmergency =
    lastState?.step === "answered" &&
    lastState.answer.kind === "message" &&
    lastState.answer.phoneNumbers.length > 0;
  const isOnlyCalling = isEmergency && !isAskingAgain && !isTyping;

  return (
    <>
      <Header title={ask.title} note={lastTurn ? undefined : ask.introduction} />
      <div className="flex flex-1 flex-col gap-6 px-5 pt-5 pb-7 laptop:px-7 laptop:pt-6">
        <div aria-live="polite" className="mx-auto flex w-full max-w-read-width flex-col gap-7">
          {turns.map((turn, index) => (
            <AskTurn
              key={index}
              turn={turn}
              isLast={turn === lastTurn}
              readyQuestions={readyQuestions}
              readAloud={readAloud}
              element={turn === lastTurn ? lastTurnElement : undefined}
              onAsk={askNext}
              onTryAgain={() =>
                void askQuestion(turn.question, turn.wasSpoken, turns.slice(0, index))
              }
              onChangeWords={isTyping ? undefined : changeWords}
            />
          ))}
        </div>
        <div className={`mx-auto w-full max-w-read-width ${lastTurn ? "mt-auto" : MIDDLE_OF_PAGE}`}>
          {isOnlyCalling && (
            <Button look="link" onClick={() => setIsAskingAgain(true)}>
              {ask.askAgain}
            </Button>
          )}
          {!isOnlyCalling && (lastTurn || isTyping) && (
            <AskBox
              key={wordsToChange}
              onAsk={askNext}
              placeholder={lastTurn ? ask.askAgain : ask.talkOrType}
              isWaiting={isWaiting}
              startText={wordsToChange}
              hasFocus={isTyping}
            />
          )}
          {!lastTurn && !isTyping && (
            <VoiceRecorder
              onHeard={(heardText) => askNext(heardText, true)}
              onTypeInstead={() => setIsTyping(true)}
            >
              {readyQuestions.length > 0 && (
                <div className="mx-auto grid w-fit gap-3 pt-5">
                  <h2 className="sr-only">{ask.orTap}</h2>
                  {readyQuestions.map((question) => (
                    <Button key={question} look="second" onClick={() => askNext(question)}>
                      {question}
                    </Button>
                  ))}
                </div>
              )}
            </VoiceRecorder>
          )}
        </div>
      </div>
    </>
  );
}

function createTurn(question: string, wasSpoken: boolean): Turn {
  return { question, wasSpoken, state: { step: "waiting" } };
}

/** A message shows nothing saved, so after one, "that tablet" still means the ones before it. */
function findPreviousAnswer(turns: Turn[]): PreviousAnswer | undefined {
  const answers = turns.flatMap(({ state }) =>
    state.step === "answered" && state.answer.kind !== "message" ? state.answer : [],
  );
  const answer = answers.at(-1);

  if (!answer) {
    return undefined;
  }

  return { personId: answer.personId, rowIds: listRows(answer).map(({ id }) => id) };
}

function listRows(answer: ListAnswer) {
  if (answer.kind === "medicines") {
    return answer.medicines;
  }

  return answer.kind === "results" ? answer.results : answer.notes;
}
