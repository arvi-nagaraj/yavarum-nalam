"use client";

import { leaveApp } from "@/components/access/leave-app";
import { SubmitButton } from "@/components/ui/submit-button";
import { usePhrases } from "@/hooks/use-phrases";

/** Says that nobody here is real, so a made-up medicine is never taken for a true one. */
export function SampleNotice() {
  const { sample } = usePhrases();

  return (
    <div className="border-b border-line">
      <div className="yn-split w-full max-w-page px-5 py-3 laptop:px-7">
        <p className="body yn-muted">{sample.notice}</p>
        <form action={() => leaveApp("/welcome")} className="flex-none">
          <SubmitButton look="link">{sample.startOwn}</SubmitButton>
        </form>
      </div>
    </div>
  );
}
