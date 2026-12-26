"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SoundBars } from "@/components/voice/sound-bars";
import { useIsReady } from "@/hooks/use-is-ready";
import { useRecorder } from "@/hooks/use-recorder";
import { phrases } from "@/shared/phrases/en";
import { heardSpeechSchema } from "@/shared/schemas/voice";
import { sendToApi } from "@/shared/send-to-api";

const { voice } = phrases;

type Problem = keyof typeof voice.problems;

type VoiceRecorderProps = {
  /** Gets the words, ready for the feature to understand. The sound is already gone. */
  onHeard: (text: string) => void;
  onTypeInstead: () => void;
  /** Something the feature wants to say here, such as that it found nothing in the words. */
  notice?: string;
};

/** The microphone, from the first tap to the words. Every voice feature shows this one. */
export function VoiceRecorder({ onHeard, onTypeInstead, notice }: VoiceRecorderProps) {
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
      setProblem(isProblem(result.code) ? result.code : "failed");
    }
  }

  function handleMicrophone() {
    if (isRecording) {
      recorder.stop();
    } else {
      setProblem(null);
      recorder.start();
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div
        aria-live="polite"
        className="flex min-h-ask-tab flex-col items-center justify-end gap-3"
      >
        {isRecording && <SoundBars levels={recorder.levels} />}
        {recorder.isTooQuiet && <p className="body">{voice.tooQuiet}</p>}
        {problem && <p className="body-strong">{voice.problems[problem]}</p>}
        {!problem && !isRecording && notice && <p className="body-strong">{notice}</p>}
      </div>
      <button
        type="button"
        className="yn-ask"
        aria-label={isRecording ? voice.stop : voice.start}
        disabled={!isReady || isHearing || recorder.step === "asking"}
        onClick={handleMicrophone}
      >
        <Icon name={isRecording ? "stop" : "ask"} size={52} />
      </button>
      <p className="lead" role="status">
        {getStatus(recorder.step, isHearing)}
      </p>
      {isRecording ? (
        <Button look="link" onClick={recorder.cancel}>
          {voice.cancel}
        </Button>
      ) : (
        <Button look="link" disabled={!isReady} onClick={onTypeInstead}>
          {voice.typeInstead}
        </Button>
      )}
      <p className="small yn-muted yn-center">{voice.privacy}</p>
    </div>
  );
}

function getStatus(step: "idle" | "asking" | "recording", isHearing: boolean) {
  if (isHearing) {
    return voice.hearing;
  }

  return { idle: voice.start, asking: voice.askingPermission, recording: voice.stop }[step];
}

function isProblem(code: string): code is Problem {
  return Object.hasOwn(voice.problems, code);
}
