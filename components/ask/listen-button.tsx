"use client";

import { Button } from "@/components/ui/button";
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
      <Button
        look="second"
        icon={step === "playing" ? "stop" : "listen"}
        isWaiting={step === "loading"}
        disabled={step === "loading"}
        onClick={() => (step === "playing" ? readAloud.stop() : void readAloud.start(text))}
      >
        {label}
      </Button>
      <div aria-live="polite">
        {step === "failed" && <p className="body yn-muted">{ask.noVoice}</p>}
      </div>
    </div>
  );
}
