"use client";

import { describeForListening } from "@/components/ask/describe-for-listening";
import { useReadAloud } from "@/hooks/use-read-aloud";
import { useEffect, useRef, useState } from "react";
import { AskBox } from "@/components/ask/ask-box";
import { AskTurn, type Turn, type TurnState } from "@/components/ask/ask-turn";
import { AskStart } from "@/components/ask/ask-start";
import { sendQuestion } from "@/components/ask/send-question";
import { takeMark } from "@/components/ask/question-from-home";
import { Button } from "@/components/ui/button";
import { usePhrases } from "@/hooks/use-phrases";
import type { PersonRows, PreviousAnswer } from "@/shared/schemas/ask";

type AskScreenProps = {
  firstQuestion: string;
  /** From what this family has saved, so each one has an answer. */
  readyQuestions: string[] | null;
};

export function AskScreen({ firstQuestion, readyQuestions }: AskScreenProps) {
  const { ask } = usePhrases();
  const [turns, setTurns] = useState<Turn[]>(() =>
    firstQuestion ? [createTurn(firstQuestion, false)] : [],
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
    const mark = takeMark(firstQuestion);

    if (mark) {
      void askQuestion(firstQuestion, mark.wasSpoken, []);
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
    <div
      className={`${lastTurn ? "max-w-app" : ""} flex w-full flex-1 flex-col gap-6 px-5 pt-5 pb-5 laptop:px-7 laptop:pt-6 laptop:pb-7`}
    >
      {/* Once there is a question, the question is what the page is about. */}
      {lastTurn && <h1 className="sr-only">{ask.title}</h1>}
      <div aria-live="polite" className="flex w-full max-w-read-width flex-col gap-7 empty:-mb-6">
        {turns.map((turn, index) => (
          <AskTurn
            key={index}
            turn={turn}
            isLast={turn === lastTurn}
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
      {!lastTurn && (
        <AskStart
          isTyping={isTyping}
          startText={wordsToChange}
          readyQuestions={readyQuestions}
          onAsk={askNext}
          onTypeInstead={() => setIsTyping(true)}
        />
      )}
      {lastTurn && (
        <div className="mt-auto w-full max-w-read-width">
          {isOnlyCalling ? (
            <Button look="link" onClick={() => setIsAskingAgain(true)}>
              {ask.askAgain}
            </Button>
          ) : (
            <AskBox
              key={wordsToChange}
              onAsk={askNext}
              placeholder={ask.askAgain}
              isWaiting={isWaiting}
              startText={wordsToChange}
              hasFocus={isTyping}
            />
          )}
        </div>
      )}
    </div>
  );
}

function createTurn(question: string, wasSpoken: boolean): Turn {
  return { question, wasSpoken, state: { step: "waiting" } };
}

/** A message shows nothing saved, so after one, "that tablet" still means the ones before it. */
function findPreviousAnswer(turns: Turn[]): PreviousAnswer | undefined {
  return turns
    .flatMap(({ question, state }) =>
      state.step === "answered" && state.answer.kind === "answer"
        ? { question, personId: state.answer.personId, rowIds: listRowIds(state.answer.people) }
        : [],
    )
    .at(-1);
}

function listRowIds(people: PersonRows[]) {
  return people.flatMap(({ notes, medicines, results }) =>
    [...notes, ...medicines, ...results].map(({ id }) => id),
  );
}
