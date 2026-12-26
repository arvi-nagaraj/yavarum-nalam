"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { usePaperReading } from "@/hooks/use-paper-reading";
import { usePhrases } from "@/hooks/use-phrases";

type ReadingPaperProps = {
  recordId: string;
  onFinished: () => void;
  onTypeInstead: () => void;
};

export function ReadingPaper({ recordId, onFinished, onTypeInstead }: ReadingPaperProps) {
  const { papers, states } = usePhrases();
  const { step, tryAgain } = usePaperReading(recordId, onFinished);

  if (step === "reading") {
    return (
      <Message isWaiting isPageTitle title={papers.readingTitle} text={papers.readingText}>
        <ButtonLink look="second" href="/home">
          {states.goHome}
        </ButtonLink>
      </Message>
    );
  }

  const text = step === "slow" ? papers.readingSlow : papers.readingStopped;

  return (
    <Message isPageTitle title={papers.readingTitle} text={text}>
      <Button onClick={tryAgain}>{states.tryAgain}</Button>
      <Button look="link" onClick={onTypeInstead}>
        {papers.typeInstead}
      </Button>
    </Message>
  );
}
