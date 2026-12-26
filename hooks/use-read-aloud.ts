"use client";
// Reads one text aloud at a time. A second tap, a new question or leaving the page stops it.

import { useEffect, useRef, useState } from "react";
import { LONGEST_SPEECH_LETTERS, speechSchema } from "@/shared/schemas/voice";
import { sendToApi } from "@/shared/send-to-api";

export type ReadAloud = ReturnType<typeof useReadAloud>;

export function useReadAloud() {
  const [text, setText] = useState<string | null>(null);
  const [step, setStep] = useState<"idle" | "loading" | "playing" | "failed">("idle");
  const audio = useRef<HTMLAudioElement | null>(null);
  // Goes up with each start and stop, so a voice that arrives late is not played.
  const turn = useRef(0);

  useEffect(
    () => () => {
      turn.current += 1;
      audio.current?.pause();
    },
    [],
  );

  function stop() {
    turn.current += 1;
    audio.current?.pause();
    setStep("idle");
  }

  async function start(newText: string) {
    stop();
    const thisTurn = turn.current;
    setText(newText);
    setStep("loading");

    const player = (audio.current ??= new Audio());
    const spoken = newText.slice(0, LONGEST_SPEECH_LETTERS);
    const result = await sendToApi("/api/speech", { text: spoken }, speechSchema);

    if (turn.current !== thisTurn) {
      return;
    }

    if (!("data" in result)) {
      setStep("failed");
      return;
    }

    player.src = `data:audio/mpeg;base64,${result.data.audio}`;
    player.onended = () => setStep("idle");
    setStep("playing");
    // Some browsers allow sound only straight after a tap. The Listen button is still there.
    await player.play().catch(() => setStep("idle"));
  }

  return {
    start,
    stop,
    getStep: (ofText: string) => (ofText === text ? step : "idle"),
  };
}
