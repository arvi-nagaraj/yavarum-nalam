"use client";

import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { CallNote } from "@/shared/schemas/ask";
import type { ReactNode } from "react";

/** One note from a call, in the caller's own words. */
export function NoteRow({ note, children }: { note: CallNote; children?: ReactNode }) {
  const { voice } = usePhrases();

  return (
    <li className="yn-row">
      <div>
        <p className="body wrap-anywhere whitespace-pre-line">
          {fill(voice.quote, { text: note.text })}
        </p>
        <p className="small yn-muted">{note.source}</p>
      </div>
      {children}
    </li>
  );
}
