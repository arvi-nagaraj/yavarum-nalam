"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { removePaper } from "@/server/papers/paper-actions";
import { phrases } from "@/shared/phrases/en";

const { papers } = phrases;

type RemovePaperProps = {
  recordId: string;
  /** "prescription", "report" or "document". */
  name: string;
};

export function RemovePaper({ recordId, name }: RemovePaperProps) {
  const [isAsking, setIsAsking] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isRemoving, startRemoving] = useTransition();

  function remove() {
    startRemoving(async () => {
      setHasFailed((await removePaper(recordId)) === false);
    });
  }

  if (!isAsking) {
    return (
      <Button look="link" onClick={() => setIsAsking(true)}>
        {papers.removePaper(name)}
      </Button>
    );
  }

  return (
    <div className="yn-note" role="group" aria-label={papers.removePaper(name)}>
      <p className="body-strong">{papers.removeQuestion(name)}</p>
      {hasFailed && (
        <p role="alert" className="body">
          {papers.removeFailed}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button look="second" disabled={isRemoving} onClick={remove}>
          {papers.removeYes}
        </Button>
        <Button look="link" onClick={() => setIsAsking(false)}>
          {papers.keep}
        </Button>
      </div>
    </div>
  );
}
