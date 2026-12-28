"use client";

import { leaveApp } from "@/components/access/leave-app";
import { SubmitButton } from "@/components/ui/submit-button";
import { usePhrases } from "@/hooks/use-phrases";

/** Says that nobody here is real, so a made-up medicine is never taken for a true one. */
export function SampleNotice() {
  const { sample } = usePhrases();

  return (
    <div className="border-b border-line">
      <div className="yn-split w-full max-w-page flex-wrap gap-y-0! px-5 py-3 laptop:px-7">
        <p className="body yn-muted min-w-0 flex-[1_1_180px]">{sample.notice}</p>
        <form action={() => leaveApp("/welcome")} className="max-w-full">
          <SubmitButton look="link">{sample.startOwn}</SubmitButton>
        </form>
      </div>
    </div>
  );
}
