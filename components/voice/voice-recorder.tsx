"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SoundBars } from "@/components/voice/sound-bars";
import { useSpeech } from "@/hooks/use-speech";
import { phrases } from "@/shared/phrases/en";

const { voice } = phrases;

type VoiceRecorderProps = {
  onHeard: (text: string) => void;
  onTypeInstead: () => void;
};

/** The large microphone, for a screen where talking is the main thing to do. */
export function VoiceRecorder({ onHeard, onTypeInstead }: VoiceRecorderProps) {
  const speech = useSpeech(onHeard);
  const { isRecording } = speech;

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div
        aria-live="polite"
        className="flex min-h-ask-tab flex-col items-center justify-end gap-3"
      >
        {isRecording && <SoundBars levels={speech.levels} />}
        {speech.isTooQuiet && <p className="body">{voice.tooQuiet}</p>}
        {speech.problem && <p className="body-strong">{speech.problem}</p>}
      </div>
      <button
        type="button"
        className="yn-ask"
        aria-label={isRecording ? voice.stop : voice.start}
        disabled={!speech.canTap}
        onClick={speech.startOrStop}
      >
        <Icon name={isRecording ? "stop" : "ask"} size={52} />
      </button>
      <p className="body-strong" role="status">
        {speech.status}
      </p>
      {isRecording ? (
        <Button look="link" onClick={speech.cancel}>
          {voice.cancel}
        </Button>
      ) : (
        <Button look="link" disabled={!speech.isReady} onClick={onTypeInstead}>
          {voice.typeInstead}
        </Button>
      )}
      <p className="small yn-muted yn-center">{voice.privacy}</p>
    </div>
  );
}
