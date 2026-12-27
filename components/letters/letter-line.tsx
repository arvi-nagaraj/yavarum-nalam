"use client";

import { useEffect, useRef, useState } from "react";
import { KolamMark } from "@/components/ui/kolam-mark";
import { RowLink } from "@/components/ui/row-link";
import { usePhrases } from "@/hooks/use-phrases";
import { letterResultSchema } from "@/shared/schemas/letter";
import { sendToApi } from "@/shared/send-to-api";

/** Opens the Sunday letter. If it isn't written yet, that happens while the rest of Home shows. */
export function LetterLine({ isWritten }: { isWritten: boolean }) {
  const { letter, titles } = usePhrases();
  const [step, setStep] = useState<"writing" | "ready" | "none">(isWritten ? "ready" : "writing");
  const hasAsked = useRef(false);

  useEffect(() => {
    // React may run this twice, and each time would use some of the day's limit.
    if (step !== "writing" || hasAsked.current) {
      return;
    }

    hasAsked.current = true;
    void sendToApi("/api/letter", {}, letterResultSchema).then((result) =>
      // Nobody was waiting for a letter, so a failure needs no message.
      setStep("data" in result && result.data.isWritten ? "ready" : "none"),
    );
  });

  if (step === "none") {
    return null;
  }

  return (
    <div className="border-b border-line" aria-live="polite">
      {step === "ready" ? (
        <RowLink href="/letter" title={titles.letter} detail={letter.about} />
      ) : (
        <p className="yn-row body justify-start!">
          <KolamMark isDrawing size={28} />
          <span className="yn-muted">{letter.writing}</span>
        </p>
      )}
    </div>
  );
}
