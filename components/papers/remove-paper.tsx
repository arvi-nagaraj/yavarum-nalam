"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { QuestionDialog } from "@/components/ui/question-dialog";
import { removePaper } from "@/server/papers/paper-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";

type RemovePaperProps = {
  recordId: string;
  /** "prescription", "report" or "document". */
  name: string;
};

export function RemovePaper({ recordId, name }: RemovePaperProps) {
  const { papers } = usePhrases();
  const dialog = useRef<HTMLDialogElement>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isRemoving, startRemoving] = useTransition();

  function remove() {
    startRemoving(async () => {
      setHasFailed((await removePaper(recordId)) === false);
    });
  }

  return (
    <>
      <IconButton
        icon="remove"
        look="plain"
        label={fill(papers.removePaper, { paper: name })}
        isTipOnLeft
        onClick={() => dialog.current?.showModal()}
      />
      <QuestionDialog element={dialog} question={fill(papers.removeQuestion, { paper: name })}>
        {hasFailed && (
          <p role="alert" className="body">
            {papers.removeFailed}
          </p>
        )}
        <div className="flex flex-col gap-3">
          <Button look="second" isWide onClick={() => dialog.current?.close()}>
            {papers.keep}
          </Button>
          <Button isWide disabled={isRemoving} onClick={remove}>
            {papers.removeYes}
          </Button>
        </div>
      </QuestionDialog>
    </>
  );
}
