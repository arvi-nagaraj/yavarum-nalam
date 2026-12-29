"use client";

import { AnswerButtons } from "@/components/ask/answer-buttons";
import { MedicineList } from "@/components/medicines/medicine-list";
import { NoteRow } from "@/components/calls/note-row";
import { Icon } from "@/components/ui/icon";
import { Message } from "@/components/ui/message";
import { ResultRow } from "@/components/ui/result-row";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { AskAnswer, PersonRows } from "@/shared/schemas/ask";
import type { ReactNode } from "react";

type AnswerViewProps = {
  answer: AskAnswer;
  /** The button that reads it aloud, beside the words it reads. */
  children: ReactNode;
};

export function AnswerView({ answer, children }: AnswerViewProps) {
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
        {children}
      </Message>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="yn-card flex flex-col gap-2">
        <p className="lead wrap-anywhere" lang={answer.language}>
          {answer.sentence}
        </p>
        {answer.isGeneral && <p className="small yn-muted">{phrases.answers.general}</p>}
        {children}
      </div>
      {answer.buttons.length > 0 && <AnswerButtons buttons={answer.buttons} />}
      {answer.people.map((person) => (
        <PersonFacts key={person.id} person={person} hasName={answer.people.length > 1} />
      ))}
    </section>
  );
}

/** What the family saved, word for word, so the answer above can be checked. */
function PersonFacts({ person, hasName }: { person: PersonRows; hasName: boolean }) {
  const { name, notes, medicines, results } = person;

  return (
    <div className="flex flex-col gap-5">
      {hasName && <h3 className="fact wrap-anywhere">{name}</h3>}
      {notes.length > 0 && (
        <ul>
          {notes.map((note) => (
            <NoteRow key={note.id} note={note} />
          ))}
        </ul>
      )}
      {medicines.length > 0 && <MedicineList medicines={medicines} headingLevel={3} />}
      {results.length > 0 && (
        <ul>
          {results.map(({ id, ...result }) => (
            <ResultRow key={id} {...result} />
          ))}
        </ul>
      )}
    </div>
  );
}
