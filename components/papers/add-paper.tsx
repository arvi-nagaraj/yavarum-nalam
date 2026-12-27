"use client";

import type { Phrases } from "@/shared/phrases/phrases";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { shrinkPhoto } from "@/components/papers/shrink-photo";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ICON_WORD_CLASSES, IconWord } from "@/components/ui/icon-word";
import { Message } from "@/components/ui/message";
import { useIsReady } from "@/hooks/use-is-ready";
import { usePhrases } from "@/hooks/use-phrases";
import { addedPaperSchema, LARGEST_PAPER_BYTES } from "@/shared/schemas/paper";
import { sendToApi } from "@/shared/send-to-api";

type Problem = keyof Phrases["papers"]["problems"];

type AddPaperProps = {
  personId: string;
  /** For a page where adding is not the main thing to do. It then shows only icons. */
  isQuiet?: boolean;
  isAtRightEdge?: boolean;
};

export function AddPaper({ personId, isQuiet = false, isAtRightEdge = false }: AddPaperProps) {
  const { papers } = usePhrases();
  const router = useRouter();
  const isReady = useIsReady();
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  // Ends by itself once the next page is open. Next.js keeps this page, so it may be shown again.
  const [isAdding, startAdding] = useTransition();
  const [problem, setProblem] = useState<Problem | null>(null);

  function add(input: HTMLInputElement) {
    const chosen = input.files?.[0];
    // Choosing the same file again must still count as a change.
    input.value = "";

    if (!chosen) {
      return;
    }

    setProblem(null);
    startAdding(async () => {
      const result = await sendPaper(chosen, personId);

      startAdding(() => {
        if (typeof result === "string") {
          setProblem(result);
        } else {
          router.push(`/records/${result.recordId}/check`);
        }
      });
    });
  }

  if (isAdding) {
    return <Message isWaiting centered="always" title={papers.adding} />;
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        aria-label={papers.takePhoto}
        onChange={(event) => add(event.currentTarget)}
      />
      <input
        ref={files}
        type="file"
        accept="image/*,application/pdf"
        hidden
        aria-label={papers.chooseFile}
        onChange={(event) => add(event.currentTarget)}
      />
      {isQuiet && (
        <div className="flex gap-5 laptop:hidden">
          <button
            type="button"
            aria-label={papers.takePhoto}
            disabled={!isReady}
            onClick={() => camera.current?.click()}
            className={ICON_WORD_CLASSES}
          >
            <IconWord icon="camera" look="main" word={papers.photoWord} />
          </button>
          <button
            type="button"
            aria-label={papers.chooseFile}
            disabled={!isReady}
            onClick={() => files.current?.click()}
            className={ICON_WORD_CLASSES}
          >
            <IconWord icon="file" word={papers.fileWord} />
          </button>
        </div>
      )}
      {!isQuiet && (
        <div className="flex flex-col gap-3 laptop:hidden">
          <Button icon="camera" isWide disabled={!isReady} onClick={() => camera.current?.click()}>
            {papers.takePhoto}
          </Button>
          <Button
            icon="file"
            look="second"
            isWide
            disabled={!isReady}
            onClick={() => files.current?.click()}
          >
            {papers.chooseFile}
          </Button>
        </div>
      )}
      {/* A laptop has no camera to point at a paper, so a file is the main way there. */}
      <div className="hidden laptop:block">
        {isQuiet ? (
          <IconButton
            icon="add"
            label={papers.addTitle}
            isTipOnLeft={isAtRightEdge}
            disabled={!isReady}
            onClick={() => files.current?.click()}
          />
        ) : (
          <Button icon="file" isWide disabled={!isReady} onClick={() => files.current?.click()}>
            {papers.chooseFile}
          </Button>
        )}
      </div>
      {problem && (
        <p role="alert" className="body-strong yn-center">
          {papers.problems[problem]}
        </p>
      )}
      {!isQuiet && <p className="body yn-muted yn-center">{papers.privacy}</p>}
    </div>
  );
}

async function sendPaper(chosen: File, personId: string) {
  const isPdf = chosen.type === "application/pdf";
  const file = isPdf ? chosen : await shrinkPhoto(chosen);

  if (!file) {
    return "unreadable_file";
  }

  if (file.size > LARGEST_PAPER_BYTES) {
    return "too_large";
  }

  const form = new FormData();
  form.set("file", file);
  form.set("personId", personId);
  const result = await sendToApi("/api/records", form, addedPaperSchema);

  if ("data" in result) {
    return result.data;
  }

  return result.code === "limit_reached" || result.code === "photo_needed" ? result.code : "failed";
}
