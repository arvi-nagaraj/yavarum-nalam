"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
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

  const isSlow = step === "slow";

  return (
    <Message
      isPageTitle
      title={isSlow ? papers.readingTitle : papers.readingStoppedTitle}
      text={isSlow ? papers.readingSlow : papers.readingStopped}
    >
      <div className="flex items-center gap-4">
        <Button onClick={tryAgain}>{states.tryAgain}</Button>
        <IconButton icon="keyboard" label={papers.typeInstead} onClick={onTypeInstead} />
      </div>
    </Message>
  );
}
