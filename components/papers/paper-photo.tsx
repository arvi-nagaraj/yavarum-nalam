"use client";

import Image from "next/image";
import { usePhrases } from "@/hooks/use-phrases";
import type { PaperRecord } from "@/server/papers/get-papers";

type PaperPhotoProps = { paper: Pick<PaperRecord, "id" | "file_type">; isWhole?: boolean };

/** The paper itself. On a phone only its top shows, and a tap opens all of it. */
export function PaperPhoto({ paper, isWhole = false }: PaperPhotoProps) {
  const { papers } = usePhrases();
  const address = `/api/records/${paper.id}/file`;
  const isPdf = paper.file_type === "application/pdf";

  return (
    <div className="flex flex-col gap-1">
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
      <a className="yn-link body-strong self-start" href={address} target="_blank" rel="noreferrer">
        {isPdf ? papers.openPdf : papers.openPhoto}
      </a>
    </div>
  );
}
