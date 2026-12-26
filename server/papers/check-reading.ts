// Moves a paper one step on: sends it to Sarvam, or looks whether Sarvam has finished.
// The browser calls this every few seconds, and it can carry on after any interruption.

import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { callFunction } from "@/server/db/call-function";
import { requireFamily } from "@/server/family/get-family";
import { findPaper, getDoctors, type PaperRecord } from "@/server/papers/get-papers";
import { readFile } from "@/server/papers/paper-files";
import { prepareReview } from "@/server/papers/prepare-review";
import { understandPaper } from "@/server/papers/understand-paper";
import { paperReplySchema } from "@/server/sarvam/paper-fields";
import { checkPaperJob, submitPaper } from "@/server/sarvam/read-paper";
import { getToday } from "@/shared/format-date";
import type { PaperDraft } from "@/shared/schemas/paper";

export async function checkReading({ recordId }: { recordId: string }) {
  const { people } = await requireFamily();
  const paper = await findPaper(recordId);

  if (!paper) {
    throw new ApiError("paper_not_found");
  }

  if (paper.status === "uploaded") {
    await startReading(paper);
    return { isReading: true };
  }

  if (paper.status !== "reading" || !paper.job_id) {
    return { isReading: false };
  }

  const job = await checkPaperJob(paper.job_id);

  if (job.status === "waiting") {
    return { isReading: true };
  }

  const reply = job.status === "done" ? paperReplySchema.safeParse(job.reply) : null;
  let draft: PaperDraft | null = null;

  if (job.status === "done" && reply?.success) {
    const meaning = await understandPaper(reply.data, { people, doctors: await getDoctors() });
    draft = prepareReview(reply.data, meaning, getToday(), job.isComplete);
  }

  await callFunction(await createServerSupabase(), "finish_reading_paper", {
    record_id: paper.id,
    // Without a draft the paper is marked as unreadable, and can still be typed in.
    draft,
  });

  return { isReading: false };
}

async function startReading(paper: PaperRecord) {
  const file = await readFile(paper);
  // The file name is plain, so that Sarvam judges the paper only by what is on it.
  const fileName = paper.file_type === "application/pdf" ? "paper.pdf" : "paper.jpg";
  const jobId = await submitPaper(new Blob([file], { type: paper.file_type }), fileName, paper.id);

  await callFunction(await createServerSupabase(), "start_reading_paper", {
    record_id: paper.id,
    job_id: jobId,
  });
}
