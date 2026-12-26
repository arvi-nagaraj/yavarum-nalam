"use client";

import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { usePhrases } from "@/hooks/use-phrases";

export function ComingSoon({ title }: { title: string }) {
  const phrases = usePhrases();
  return (
    <>
      <Header title={title} />
      <div className="p-5 laptop:px-7">
        <Message title={phrases.states.comingSoonTitle} />
      </div>
    </>
  );
}
