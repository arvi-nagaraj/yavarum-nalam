"use client";

import Link from "next/link";
import { HomeAskBox } from "@/components/home/home-ask-box";
import { ReadyQuestions } from "@/components/home/ready-questions";
import { Icon } from "@/components/ui/icon";
import { Kolam } from "@/components/ui/kolam";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { TwoColumns } from "@/components/ui/two-columns";
import { usePhrases } from "@/hooks/use-phrases";

type HomeHeaderProps = {
  /** False when there is nothing saved to ask about, or the list of first steps already asks. */
  canAsk: boolean;
  /** Ready to tap. Null while they must be written. */
  questions: string[] | null;
};

/** Asks after everyone, with a box to talk or type in. A question opens Ask with the answer. */
export function HomeHeader({ canAsk, questions }: HomeHeaderProps) {
  const phrases = usePhrases();
  return (
    <header className="yn-header px-0!">
      {/* The same width and columns as the page below, so their edges line up. */}
      <div className="relative w-full max-w-page px-5 laptop:px-7">
        {/* Without the box, the header is too short for it. */}
        {canAsk && (
          <Kolam className="yn-kolam top-0! right-7! hidden size-[calc(var(--space-7)*2.4)] laptop:block" />
        )}
        <TwoColumns>
          <div className="flex flex-col gap-3">
            <div className="yn-split min-h-(--tap-min)">
              <h1 className="title">{phrases.home.title}</h1>
              {/* A laptop has this in its side menu. */}
              <Link
                href="/settings"
                aria-label={phrases.menu.settings}
                className={`${ROUND_BUTTON_CLASSES.onHeader} laptop:hidden!`}
              >
                <Icon name="settings" />
              </Link>
            </div>
            {canAsk && (
              <>
                <HomeAskBox />
                <div>
                  <ReadyQuestions key={questions?.join() ?? ""} questions={questions} />
                </div>
              </>
            )}
          </div>
        </TwoColumns>
      </div>
    </header>
  );
}
