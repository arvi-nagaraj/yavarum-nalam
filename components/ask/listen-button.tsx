"use client";

import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";
import type { ReadAloud } from "@/hooks/use-read-aloud";

export function ListenButton({ text, readAloud }: { text: string; readAloud: ReadAloud }) {
  const { ask } = usePhrases();
  const step = readAloud.getStep(text);
  const label = {
    idle: ask.listen,
    loading: ask.gettingVoice,
    playing: ask.stopListening,
    failed: ask.listen,
  }[step];

  return (
    <div>
      {/* The margin puts the icon, not its larger tap area, in line with the answer. */}
      <button
        type="button"
        aria-label={label}
        onClick={() => (step === "playing" ? readAloud.stop() : void readAloud.start(text))}
        disabled={step === "loading"}
        className="yn-icon-tip -ml-4 flex laptop:-ml-3 size-(--tap-main) cursor-pointer items-center justify-center rounded-pill border-0 bg-transparent p-0 text-action"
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
