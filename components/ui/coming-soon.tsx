"use client";

import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { usePhrases } from "@/hooks/use-phrases";

export function ComingSoon({ title }: { title: string }) {
  const phrases = usePhrases();
  return (
    <>
      <Header title={title} />
      <div className="flex flex-1 flex-col p-5 laptop:px-7">
        <MiddleBlock>
          <Message centered="onLaptop" title={phrases.states.comingSoonTitle} />
        </MiddleBlock>
      </div>
    </>
  );
}
