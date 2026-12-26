"use client";
// Asks every few seconds whether a paper has been read. Each question also moves it on, so a
// paper left half done carries on when someone opens it again.

import { useEffect, useState } from "react";
import { readingStatusSchema } from "@/shared/schemas/paper";
import { sendToApi } from "@/shared/send-to-api";

const ASK_EVERY_MILLISECONDS = 3_000;
const SLOW_AFTER_MILLISECONDS = 120_000;

type ReadingStep = "reading" | "slow" | "stopped";

export function usePaperReading(recordId: string, onFinished: () => void) {
  const [step, setStep] = useState<ReadingStep>("reading");
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let hasLeft = false;

    async function ask() {
      const result = await sendToApi(`/api/records/${recordId}/status`, {}, readingStatusSchema);

      if (hasLeft) {
        return;
      }

      if (!("data" in result)) {
        setStep("stopped");
      } else if (!result.data.isReading) {
        onFinished();
      } else if (Date.now() - startedAt > SLOW_AFTER_MILLISECONDS) {
        setStep("slow");
      } else {
        timer = setTimeout(() => void ask(), ASK_EVERY_MILLISECONDS);
      }
    }

    void ask();

    return () => {
      hasLeft = true;
      clearTimeout(timer);
    };
  }, [recordId, attempt, onFinished]);

  function tryAgain() {
    setStep("reading");
    setAttempt((count) => count + 1);
  }

  return { step, tryAgain };
}
