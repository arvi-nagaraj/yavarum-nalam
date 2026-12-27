"use client";

import Link from "next/link";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { CallNote } from "@/shared/schemas/ask";
import type { ReactNode } from "react";

type NoteRowProps = {
  note: CallNote;
  /** In a list about several people: who it is about, and their page, which a tap opens. */
  person?: { name: string; href: string };
  children?: ReactNode;
};

/** One note from a call, in the caller's own words. */
export function NoteRow({ note, person, children }: NoteRowProps) {
  const { voice } = usePhrases();
  const words = (
    <>
      {person && <span className="fact wrap-anywhere">{person.name}</span>}
      <span className="body wrap-anywhere whitespace-pre-line">
        {fill(voice.quote, { text: note.text })}
      </span>
      <span className="small yn-muted">{note.source}</span>
    </>
  );

  return (
    <li className="yn-row">
      {person ? (
        <Link href={person.href} className="flex-1 text-ink no-underline">
          {words}
        </Link>
      ) : (
        <div>{words}</div>
      )}
      {children}
    </li>
  );
}
