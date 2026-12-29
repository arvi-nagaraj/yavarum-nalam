"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";
import { readyQuestionsSchema } from "@/shared/schemas/ask";
import { sendToApi } from "@/shared/send-to-api";

const MOST_READY_QUESTIONS = 3;

type ReadyQuestionsProps = {
  /** Null means they are out of date, so new ones are written while the page shows. */
  questions: string[] | null;
  onAsk: (question: string) => void;
};

/** Questions to tap, written from what the family has saved. */
export function ReadyQuestions({ questions, onAsk }: ReadyQuestionsProps) {
  const { ask, home } = usePhrases();
  const [shown, setShown] = useState(questions);
  const hasAsked = useRef(false);

  useEffect(() => {
    // React may run this twice, and each time would use some of the day's limit.
    if (shown || hasAsked.current) {
      return;
    }

    hasAsked.current = true;
    void sendToApi("/api/questions", {}, readyQuestionsSchema).then((result) =>
      // People can still talk or type, so a failure needs no message.
      setShown("data" in result ? result.data.questions : []),
    );
  });

  if (!shown) {
    return (
      <p role="status" className="body yn-muted flex min-h-(--tap-min) items-center gap-3">
        <KolamMark isDrawing size={28} />
        {home.writingQuestions}
      </p>
    );
  }

  return shown.length > 0 ? (
    <section className="flex flex-wrap justify-center gap-x-4 gap-y-1">
      <h2 className="sr-only">{ask.orTap}</h2>
      {shown.slice(0, MOST_READY_QUESTIONS).map((question) => (
        <Button key={question} look="second" onClick={() => onAsk(question)}>
          {question}
        </Button>
      ))}
    </section>
  ) : null;
}
