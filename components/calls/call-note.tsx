"use client";

import { useState, useTransition } from "react";
import { RemoveNote } from "@/components/calls/remove-note";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { KolamMark } from "@/components/ui/kolam-mark";
import { MiddleBlock } from "@/components/ui/middle-block";
import { VoiceRecorder } from "@/components/voice/voice-recorder";
import { saveCallNote, undoCall } from "@/server/calls/call-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { LONGEST_NOTE_LETTERS } from "@/shared/schemas/call";

type CallNoteProps = {
  callId: string;
  savedNote: string | null;
  canUndo: boolean;
  /** Where to go afterwards. */
  nextPage: string;
};

type Step = "talking" | "typing" | "checking";

/** Say or type how the call was. What was heard is always checked before it is saved. */
export function CallNote({ callId, savedNote, canUndo, nextPage }: CallNoteProps) {
  const { calls, check, titles, voice } = usePhrases();
  const [step, setStep] = useState<Step>(savedNote ? "typing" : "talking");
  const [note, setNote] = useState(savedNote ?? "");
  const [hasLeftStart, setHasLeftStart] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, startSaving] = useTransition();

  function run(action: () => Promise<boolean>) {
    startSaving(async () => setHasFailed(await action()));
  }

  const problem = (
    <div aria-live="polite">{hasFailed && <p className="body-strong">{calls.failed}</p>}</div>
  );

  if (step === "talking") {
    return (
      <MiddleBlock>
        <div className="flex flex-col gap-4 laptop:pb-5">
          <div className="yn-split">
            <div className="flex items-center gap-3 text-action">
              {/* Calling home is what the app is for, so this line is drawn once and stays. */}
              <KolamMark isDrawnOnce={!hasLeftStart} />
              <p role="status" className="body yn-muted">
                {calls.saved}
              </p>
            </div>
            {canUndo && (
              <span className="flex-none">
                <Button look="link" disabled={isSaving} onClick={() => run(() => undoCall(callId))}>
                  {calls.undo}
                </Button>
              </span>
            )}
          </div>
          {problem}
          <h1 className="title">{calls.howWasIt}</h1>
          <p className="body yn-muted">{calls.example}</p>
        </div>
        {/* The room above is for the sound bars, so they never cover the example. */}
        <div className="mt-auto pt-[calc(var(--space-7)*1.5)] text-center laptop:pt-7">
          <VoiceRecorder
            onHeard={(text) => {
              setNote(text);
              setHasLeftStart(true);
              setStep("checking");
            }}
            onTypeInstead={() => {
              setHasLeftStart(true);
              setStep("typing");
            }}
          >
            <ButtonLink look="link" href="/home">
              {calls.skip}
            </ButtonLink>
          </VoiceRecorder>
        </div>
      </MiddleBlock>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveCallNote(callId, note, nextPage));
      }}
      className="middle-block flex w-full max-w-read-width flex-1 flex-col gap-4 laptop:m-auto laptop:flex-none"
    >
      <div className="yn-split">
        <h1 className="title">{step === "checking" ? titles.checkPaper : calls.howWasIt}</h1>
        {savedNote && (
          <div className="-my-2">
            <RemoveNote callId={callId} nextPage={nextPage} />
          </div>
        )}
      </div>
      <label className="flex flex-col gap-3">
        <span className="body yn-muted">{calls.familySees}</span>
        <textarea
          value={note}
          rows={5}
          required
          maxLength={LONGEST_NOTE_LETTERS}
          onChange={(event) => setNote(event.target.value)}
          className="body w-full resize-none rounded-md border border-control-line bg-surface-raised p-4 text-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
        />
      </label>
      {problem}
      <div className="flex items-center gap-4">
        {!savedNote && (
          <IconButton
            icon="ask"
            look="voice"
            label={step === "checking" ? calls.sayAgain : calls.talkInstead}
            onClick={() => setStep("talking")}
          />
        )}
        <Button type="submit" isWide disabled={isSaving}>
          {isSaving ? check.saving : calls.saveNote}
        </Button>
      </div>
      <div className="self-center">
        <ButtonLink look="link" href={savedNote ? nextPage : "/home"}>
          {savedNote ? voice.cancel : calls.skip}
        </ButtonLink>
      </div>
    </form>
  );
}
