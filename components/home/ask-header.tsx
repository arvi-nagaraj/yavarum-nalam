"use client";

import { HomeAskBox } from "@/components/home/home-ask-box";
import { ReadyQuestions } from "@/components/home/ready-questions";
import { Kolam } from "@/components/ui/kolam";
import { usePhrases } from "@/hooks/use-phrases";

/** A box to talk or type in, and questions that are ready to tap. Both open Ask with the answer. */
export function AskHeader({ questions }: { questions: string[] | null }) {
  const phrases = usePhrases();
  return (
    <header className="yn-header laptop:px-7!">
      <Kolam className="yn-kolam hidden size-[calc(var(--space-7)*2.4)] laptop:block" />
      <h1 className="title">{phrases.home.askTitle}</h1>
      <div className="mt-3 flex max-w-[calc(var(--read-width)-var(--space-7)*2)] flex-col gap-3">
        <HomeAskBox />
        <div>
          <ReadyQuestions key={questions?.join() ?? ""} questions={questions} />
        </div>
      </div>
    </header>
  );
}
