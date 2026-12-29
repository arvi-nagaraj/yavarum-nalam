"use client";

import Image from "next/image";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { useIsLaptop } from "@/hooks/use-is-laptop";
import { usePhrases } from "@/hooks/use-phrases";
import type { ReactNode } from "react";
import type { PaperRecord } from "@/server/papers/get-papers";

type PaperPhotoProps = {
  paper: Pick<PaperRecord, "id" | "file_type">;
  isWhole?: boolean;
  children?: ReactNode;
};

/** The paper itself, with anything else to do with it beside the way to open it. A phone shows the top of a photo, or a link to a PDF. A tap opens all of it. */
export function PaperPhoto({ paper, isWhole = false, children }: PaperPhotoProps) {
  const { papers } = usePhrases();
  const isLaptop = useIsLaptop();
  const address = `/api/records/${paper.id}/file`;
  const isPdf = paper.file_type === "application/pdf";

  return (
    <div className="flex flex-col gap-1">
      {/* A phone can't show a PDF inside a page, and may download it instead. */}
      {isPdf && isLaptop && (
        <iframe
          src={`${address}#toolbar=0&navpanes=0&view=FitH`}
          title={papers.photo}
          className="h-[calc(100dvh-var(--space-7)*3.5)] w-full rounded-md border border-line"
        />
      )}
      {!isPdf && (
        <div
          className={
            isWhole
              ? ""
              : "max-h-[calc(var(--phone-width)/1.5)] overflow-hidden rounded-md laptop:max-h-none"
          }
        >
          {/* The real size isn't known here, so the photo keeps its own shape. */}
          <Image
            src={address}
            alt={papers.photo}
            width={1200}
            height={1600}
            unoptimized
            className="block h-auto w-full"
          />
        </div>
      )}
      <div className="yn-split">
        {isPdf && !isLaptop ? (
          // Nothing else on a phone shows that there is a document, so this keeps its words.
          <a
            className="yn-link body-strong gap-2 self-start"
            href={address}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="file" size={22} />
            {papers.openPdf}
          </a>
        ) : (
          <a
            className={`${ROUND_BUTTON_CLASSES.plain} -ml-3`}
            aria-label={isPdf ? papers.openPdf : papers.openPhoto}
            href={address}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="expand" />
          </a>
        )}
        {children}
      </div>
    </div>
  );
}
