"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type ComponentProps } from "react";
import { ReadingPaper } from "@/components/papers/reading-paper";
import { ReviewPaper } from "@/components/papers/review-paper";

type CheckPaperProps = ComponentProps<typeof ReviewPaper> & { isReading: boolean };

/** Waits while the paper is being read, then shows what was found. */
export function CheckPaper({ isReading, ...review }: CheckPaperProps) {
  const router = useRouter();
  const [isTyping, setIsTyping] = useState(false);
  // Loads the page again, because the draft is only in the database.
  const showDraft = useCallback(() => router.refresh(), [router]);

  if (isReading && !isTyping) {
    return (
      <ReadingPaper
        recordId={review.recordId}
        onFinished={showDraft}
        onTypeInstead={() => setIsTyping(true)}
      />
    );
  }

  return <ReviewPaper {...review} />;
}
