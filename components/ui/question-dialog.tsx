"use client";

import { useId, type ReactNode, type Ref } from "react";

type QuestionDialogProps = {
  /** Open it with showModal(), so that Escape closes it and the page behind can't be used. */
  element: Ref<HTMLDialogElement>;
  question: string;
  /** The safe answer comes first, because the first button gets the focus. */
  children: ReactNode;
};

/** A question over the page, for something that can't be undone. */
export function QuestionDialog({ element, question, children }: QuestionDialogProps) {
  const questionId = useId();

  return (
    <dialog
      ref={element}
      aria-labelledby={questionId}
      // The box inside fills the dialog, so a click on the dialog itself is a click outside.
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close();
        }
      }}
      className="m-auto w-[calc(100%-var(--space-5)*2)] max-w-phone-width rounded-lg border border-line bg-surface-raised p-0 text-ink backdrop:bg-transparent backdrop:backdrop-brightness-50"
    >
      <div className="flex flex-col gap-5 p-5">
        <h2 id={questionId} className="fact">
          {question}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
