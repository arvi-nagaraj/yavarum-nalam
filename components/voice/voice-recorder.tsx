"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { InfoTip } from "@/components/ui/info-tip";
import { KolamMark } from "@/components/ui/kolam-mark";
import { VoiceRing } from "@/components/voice/voice-ring";
import { useSpeech } from "@/hooks/use-speech";
import { usePhrases } from "@/hooks/use-phrases";
import type { ReactNode } from "react";

type VoiceRecorderProps = {
  onHeard: (text: string) => void;
  onTypeInstead: () => void;
  /** Other ways to start. They can't be tapped while someone talks, but keep their place. */
  children?: ReactNode;
};

/** For a screen where talking is the main thing to do. The words always say what a tap does. */
export function VoiceRecorder({ onHeard, onTypeInstead, children }: VoiceRecorderProps) {
  const { voice } = usePhrases();
  const speech = useSpeech(onHeard);
  const isTalking = speech.isRecording || speech.isBusy;

  return (
    <div className="flex w-full flex-col items-center gap-3 text-center">
      <button
        type="button"
        className="yn-ask size-[88px]!"
        aria-label={speech.status}
        disabled={!speech.isReady}
        aria-disabled={speech.isBusy}
        onClick={speech.startOrStop}
      >
        {speech.isRecording && <VoiceRing level={speech.levels.at(-1) ?? 0} />}
        {speech.isHearing ? (
          <KolamMark isDrawing size={44} />
        ) : (
          <Icon name={speech.isRecording ? "stop" : "ask"} size={36} />
        )}
      </button>
      <p role="status" className="fact">
        {speech.status}
      </p>
      <div aria-live="polite">
        {speech.isTooQuiet && <p className="body">{voice.tooQuiet}</p>}
        {speech.problem && <p className="body-strong">{speech.problem}</p>}
        <p className="sr-only">{speech.timeWarning}</p>
      </div>
      {speech.secondsLeft && (
        <p aria-hidden="true" className="body yn-muted">
          {speech.secondsLeft}
        </p>
      )}
      <div className="flex min-h-(--tap-min) items-center">
        {speech.isRecording ? (
          <IconButton icon="close" label={voice.cancel} onClick={speech.cancel} />
        ) : (
          // Its place is kept while the words are written down, so nothing moves.
          <div className={`relative ${speech.isBusy ? "invisible" : ""}`}>
            <Button
              look="second"
              icon="keyboard"
              disabled={!speech.isReady}
              onClick={onTypeInstead}
            >
              {voice.typeInstead}
            </Button>
            {/* Outside the words, so they stay in the middle. */}
            <div className="absolute top-0 left-full">
              <InfoTip label={voice.privacyLabel} text={voice.privacy} />
            </div>
          </div>
        )}
      </div>
      {children && <div className={isTalking ? "invisible" : undefined}>{children}</div>}
    </div>
  );
}
