"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { AskBox } from "@/components/ask/ask-box";
import { markQuestion } from "@/components/ask/question-from-home";
import { usePhrases } from "@/hooks/use-phrases";

/** Opens Ask with the answer. */
export function HomeAskBox() {
  const phrases = usePhrases();
  const router = useRouter();
  const [isOpening, startOpening] = useTransition();

  function openAnswer(question: string, wasSpoken: boolean) {
    const query = new URLSearchParams({ question });

    // Ask then offers to correct misheard words.
    if (wasSpoken) {
      query.set("spoken", "yes");
    }

    markQuestion(question);
    startOpening(() => router.push(`/ask?${query}`));
  }

  return <AskBox onAsk={openAnswer} placeholder={phrases.ask.talkOrType} isWaiting={isOpening} />;
}
