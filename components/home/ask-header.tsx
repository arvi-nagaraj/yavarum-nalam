"use client";

import { HomeAskBox } from "@/components/home/home-ask-box";
import { ReadyQuestions } from "@/components/home/ready-questions";
import { Kolam } from "@/components/ui/kolam";
import { TwoColumns } from "@/components/ui/two-columns";
import { usePhrases } from "@/hooks/use-phrases";

/** A box to talk or type in, and questions that are ready to tap. Both open Ask with the answer. */
export function AskHeader({ questions }: { questions: string[] | null }) {
  const phrases = usePhrases();
  return (
    <header className="yn-header px-0!">
      {/* The same width and columns as the page below, so their edges line up. */}
      <div className="relative w-full max-w-page px-5 laptop:px-7">
        <Kolam className="yn-kolam top-0! right-7! hidden size-[calc(var(--space-7)*2.4)] laptop:block" />
        <TwoColumns>
          <div className="flex flex-col gap-3">
            <h1 className="title pb-2">{phrases.home.askTitle}</h1>
            <HomeAskBox />
            <div>
              <ReadyQuestions key={questions?.join() ?? ""} questions={questions} />
            </div>
          </div>
        </TwoColumns>
      </div>
    </header>
  );
}
