"use client";
// From a tap on the microphone to the words. Every voice feature uses this one.

import type { Phrases } from "@/shared/phrases/phrases";
import { useState } from "react";
import { useIsReady } from "@/hooks/use-is-ready";
import { useRecorder } from "@/hooks/use-recorder";
import { usePhrases } from "@/hooks/use-phrases";
import { heardSpeechSchema } from "@/shared/schemas/voice";
import { sendToApi } from "@/shared/send-to-api";

type Problem = keyof Phrases["voice"]["problems"];

/** "onHeard" gets the words, ready for the feature to understand. The sound is already gone. */
export function useSpeech(onHeard: (text: string) => void) {
  const { voice } = usePhrases();
  const isReady = useIsReady();
  const [isHearing, setIsHearing] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const recorder = useRecorder({
    onRecorded: (recording) => void hear(recording),
    onProblem: setProblem,
  });
  const isRecording = recorder.step === "recording";

  async function hear(recording: Blob) {
    setIsHearing(true);
    const form = new FormData();
    form.set("recording", recording);
    const result = await sendToApi("/api/voice", form, heardSpeechSchema);
    setIsHearing(false);

    if ("data" in result) {
      onHeard(result.data.text);
    } else {
      setProblem(isProblem(result.code, voice) ? result.code : "failed");
    }
  }

  function startOrStop() {
    if (isRecording) {
      recorder.stop();
    } else {
      setProblem(null);
      recorder.start();
    }
  }

  return {
    isReady,
    isRecording,
    isHearing,
    isAsking: recorder.step === "asking",
    canTap: isReady && !isHearing && recorder.step !== "asking",
    isTooQuiet: recorder.isTooQuiet,
    levels: recorder.levels,
    problem: problem && voice.problems[problem],
    status: getStatus(recorder.step, isHearing, voice),
    startOrStop,
    cancel: recorder.cancel,
  };
}

function getStatus(
  step: "idle" | "asking" | "recording",
  isHearing: boolean,
  voice: Phrases["voice"],
) {
  if (isHearing) {
    return voice.hearing;
  }

  return { idle: voice.start, asking: voice.askingPermission, recording: voice.stop }[step];
}

function isProblem(code: string, voice: Phrases["voice"]): code is Problem {
  return Object.hasOwn(voice.problems, code);
}
