"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { InfoTip } from "@/components/ui/info-tip";
import { KolamMark } from "@/components/ui/kolam-mark";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { SoundBars } from "@/components/voice/sound-bars";
import { useSpeech } from "@/hooks/use-speech";
import { usePhrases } from "@/hooks/use-phrases";
import type { ReactNode } from "react";

type VoiceRecorderProps = {
  onHeard: (text: string) => void;
  onTypeInstead: () => void;
  /** Other ways to start. They can't be tapped while someone talks, but keep their place. */
  children?: ReactNode;
};

/** The large microphone, for a screen where talking is the main thing to do. */
export function VoiceRecorder({ onHeard, onTypeInstead, children }: VoiceRecorderProps) {
  const { voice } = usePhrases();
  const speech = useSpeech(onHeard);
  const { isRecording } = speech;
  const isIdle = !isRecording && !speech.isHearing && !speech.isAsking;
  const canTapOthers = isIdle && speech.isReady;

  return (
    <div className="relative flex flex-col items-center gap-3 text-center">
      {/* Above the microphone without taking room, so nothing moves when someone starts to talk. */}
      {isRecording && (
        <div className="absolute bottom-full pb-4">
          <SoundBars levels={speech.levels} />
        </div>
      )}
      <div aria-live="polite" className="flex flex-col items-center gap-3">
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
        {speech.isHearing ? (
          <KolamMark isDrawing size={64} />
        ) : (
          <Icon name={isRecording ? "stop" : "ask"} size={52} />
        )}
      </button>
      {/* The margin keeps room for the note's icon, however long the words are. */}
      <div className="relative mx-[var(--tap-min)]">
        <p className="body-strong" role="status">
          {speech.status}
        </p>
        {/* Beside the words, so they stay in the middle under the microphone. */}
        {isIdle && (
          <div className="absolute top-1/2 left-full -translate-y-1/2">
            <InfoTip label={voice.privacyLabel} text={voice.privacy} />
          </div>
        )}
      </div>
      {/* The same height for both, so nothing below moves. */}
      <div className="flex min-h-(--tap-main) items-center">
        {isRecording ? (
          <Button look="link" onClick={speech.cancel}>
            {voice.cancel}
          </Button>
        ) : (
          <button
            type="button"
            aria-label={voice.typeInstead}
            disabled={!speech.isReady}
            onClick={onTypeInstead}
            className={ROUND_BUTTON_CLASSES.second}
          >
            <Icon name="keyboard" />
          </button>
        )}
      </div>
      {children && <div className={canTapOthers ? "w-full" : "invisible w-full"}>{children}</div>}
    </div>
  );
}
