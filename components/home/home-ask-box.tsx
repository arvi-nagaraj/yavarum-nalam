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
    // Ask then offers to correct misheard words, and reads the answer aloud.
    markQuestion(question, wasSpoken);
    startOpening(() => router.push(`/ask?${new URLSearchParams({ question })}`));
  }

  return <AskBox onAsk={openAnswer} placeholder={phrases.ask.title} isWaiting={isOpening} />;
}
