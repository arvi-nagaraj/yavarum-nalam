"use client";

import { ListenButton } from "@/components/ask/listen-button";
import { useReadAloud } from "@/hooks/use-read-aloud";

export function LetterListen({ text }: { text: string }) {
  return <ListenButton isRound text={text} readAloud={useReadAloud()} />;
}
