"use client";

import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { usePhrases } from "@/hooks/use-phrases";
import type { ReadAloud } from "@/hooks/use-read-aloud";

type ListenButtonProps = {
  text: string;
  readAloud: ReadAloud;
  /** For a place at the right edge of a page, with no text to line up with. */
  isRound?: boolean;
};

// The margin puts the icon, not its larger tap area, in line with the answer.
const IN_LINE =
  "yn-icon-tip -ml-4 flex laptop:-ml-3 size-(--tap-main) cursor-pointer items-center justify-center rounded-pill border-0 bg-transparent p-0 text-action";

export function ListenButton({ text, readAloud, isRound = false }: ListenButtonProps) {
  const { ask } = usePhrases();
  const step = readAloud.getStep(text);
  const label = {
    idle: ask.listen,
    loading: ask.gettingVoice,
    playing: ask.stopListening,
    failed: ask.listen,
  }[step];

  return (
    <div className={isRound ? "flex flex-col items-end text-right" : undefined}>
      <button
        type="button"
        aria-label={label}
        onClick={() => (step === "playing" ? readAloud.stop() : void readAloud.start(text))}
        disabled={step === "loading"}
        className={isRound ? `${ROUND_BUTTON_CLASSES.second} ${TIP_ON_LEFT}` : IN_LINE}
      >
        {step === "loading" ? (
          <KolamMark isDrawing size={24} />
        ) : (
          <Icon name={step === "playing" ? "stop" : "listen"} />
        )}
      </button>
      <div aria-live="polite">
        {step === "failed" && <p className="body yn-muted">{ask.noVoice}</p>}
      </div>
    </div>
  );
}
