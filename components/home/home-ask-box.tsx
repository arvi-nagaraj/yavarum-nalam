"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { AskBox } from "@/components/ask/ask-box";
import { phrases } from "@/shared/phrases/en";

/** Opens Ask with the answer. */
export function HomeAskBox() {
  const router = useRouter();
  const [isOpening, startOpening] = useTransition();

  function openAnswer(question: string, wasSpoken: boolean) {
    const query = new URLSearchParams({ question });

    // Ask then offers to correct misheard words.
    if (wasSpoken) {
      query.set("spoken", "yes");
    }

    startOpening(() => router.push(`/ask?${query}`));
  }

  return <AskBox onAsk={openAnswer} placeholder={phrases.ask.talkOrType} isWaiting={isOpening} />;
}
