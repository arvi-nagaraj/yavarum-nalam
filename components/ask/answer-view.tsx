"use client";

import { MedicineList } from "@/components/medicines/medicine-list";
import { NoteRow } from "@/components/calls/note-row";
import { Icon } from "@/components/ui/icon";
import { Message } from "@/components/ui/message";
import { ResultRow } from "@/components/ui/result-row";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { AskAnswer } from "@/shared/schemas/ask";

export function AnswerView({ answer }: { answer: AskAnswer }) {
  const phrases = usePhrases();
  if (answer.kind === "message") {
    return (
      <Message title={answer.title} text={answer.text}>
        {answer.phoneNumbers.map(({ label, phoneNumber }) => (
          <div key={phoneNumber} className="flex w-full max-w-phone-width flex-col gap-2 pt-2">
            <p className="body-strong">{label}</p>
            <a href={`tel:${phoneNumber}`} className="yn-btn yn-btn--wide number">
              <Icon name="call" />
              {fill(phrases.emergency.callNumber, { phoneNumber })}
            </a>
          </div>
        ))}
      </Message>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <p className="title wrap-anywhere" lang={answer.language}>
        {answer.sentence}
      </p>
      {answer.kind === "medicines" && (
        <MedicineList medicines={answer.medicines} headingLevel={3} />
      )}
      {answer.kind === "notes" && (
        <ul>
          {answer.notes.map((note) => (
            <NoteRow key={note.id} note={note} />
          ))}
        </ul>
      )}
      {answer.kind === "results" && (
        <ul>
          {answer.results.map(({ id, ...result }) => (
            <ResultRow key={id} {...result} />
          ))}
        </ul>
      )}
    </section>
  );
}
