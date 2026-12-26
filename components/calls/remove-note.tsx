"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { QuestionDialog } from "@/components/ui/question-dialog";
import { saveCallNote } from "@/server/calls/call-actions";
import { usePhrases } from "@/hooks/use-phrases";

export function RemoveNote({ callId, nextPage }: { callId: string; nextPage: string }) {
  const { calls, papers } = usePhrases();
  const dialog = useRef<HTMLDialogElement>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isRemoving, startRemoving] = useTransition();

  return (
    <>
      <IconButton
        icon="remove"
        look="plain"
        label={calls.removeNote}
        isTipOnLeft
        onClick={() => dialog.current?.showModal()}
      />
      <QuestionDialog element={dialog} question={calls.removeQuestion}>
        {hasFailed && (
          <p role="alert" className="body">
            {papers.removeFailed}
          </p>
        )}
        <div className="flex flex-col gap-3">
          <Button look="second" isWide onClick={() => dialog.current?.close()}>
            {papers.keep}
          </Button>
          <Button
            isWide
            disabled={isRemoving}
            onClick={() =>
              startRemoving(async () => setHasFailed(await saveCallNote(callId, "", nextPage)))
            }
          >
            {papers.removeYes}
          </Button>
        </div>
      </QuestionDialog>
    </>
  );
}
