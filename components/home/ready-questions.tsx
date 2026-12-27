"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { markQuestion } from "@/components/ask/question-from-home";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";
import { readyQuestionsSchema } from "@/shared/schemas/ask";
import { sendToApi } from "@/shared/send-to-api";

type ReadyQuestionsProps = {
  /** Null means they are out of date, so new ones are written while the rest of Home shows. */
  questions: string[] | null;
  expectedCount: number;
};

/** Questions to tap, written from what the family has saved. */
export function ReadyQuestions({ questions, expectedCount }: ReadyQuestionsProps) {
  const phrases = usePhrases();
  const [shown, setShown] = useState(questions);
  const hasAsked = useRef(false);

  useEffect(() => {
    // React may run this twice, and each time would use some of the day's limit.
    if (shown || hasAsked.current) {
      return;
    }

    hasAsked.current = true;
    void sendToApi("/api/questions", {}, readyQuestionsSchema).then((result) =>
      // Without them the question box is still there, so a failure needs no message.
      setShown("data" in result ? result.data.questions : []),
    );
  });

  if (!shown) {
    return (
      // Keeps room for the questions, so the page below doesn't jump when they come.
      <div style={{ minHeight: `calc(var(--tap-main) * ${expectedCount})` }}>
        <p role="status" className="yn-ready body justify-start! gap-3!">
          <KolamMark isDrawing size={28} />
          {phrases.home.writingQuestions}
        </p>
      </div>
    );
  }

  return shown.map((question) => (
    <Link
      key={question}
      href={{ pathname: "/ask", query: { question } }}
      className="yn-ready body"
      onClick={() => markQuestion(question)}
    >
      <span>{question}</span>
      <Icon name="open" size={20} />
    </Link>
  ));
}
