// Sends one photo or PDF to Sarvam Document AI, which works on it as a job, and gets the reply.

import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import { ApiError } from "@/server/api-error";
import { PAPER_FIELDS, PAPER_INSTRUCTIONS } from "@/server/sarvam/paper-fields";
import { sendToSarvam } from "@/server/sarvam/send-request";

const JOB_PATH = "/doc-ai/v1/job";
const JOB_TIMEOUT_MILLISECONDS = 120_000;
const CHECK_EVERY_MILLISECONDS = 2_000;

const jobSchema = z.object({ job_id: z.string(), status: z.string() });

/** Sends a paper and waits for it. Only for test scripts: the app checks again every few seconds. */
export async function readPaper(paper: Blob, fileName: string) {
  const jobId = await submitPaper(paper, fileName, randomUUID());
  const deadline = Date.now() + JOB_TIMEOUT_MILLISECONDS;

  while (Date.now() < deadline) {
    const job = await checkPaperJob(jobId);

    if (job.status === "done") {
      return { reply: job.reply, isComplete: job.isComplete };
    }

    if (job.status === "failed") {
      throw new ApiError("ai_unavailable");
    }

    await wait(CHECK_EVERY_MILLISECONDS);
  }

  console.warn("sarvam extract job took too long");
  throw new ApiError("ai_unavailable");
}

/** The same key always gives the first job back, so one paper is never paid for twice. */
export async function submitPaper(paper: Blob, fileName: string, paperKey: string) {
  const form = new FormData();
  form.set("file", paper, fileName);
  form.set("schema", JSON.stringify(PAPER_FIELDS));
  form.set("instructions", PAPER_INSTRUCTIONS);
  form.set("language", "en-IN");
  form.set("mode", "basic");

  const reply = await sendJobRequest("/extract", {
    method: "POST",
    headers: { "Idempotency-Key": paperKey },
    body: form,
  });
  const jobId = readJob(reply).job_id;
  // The job is already paid for, so its ID must survive a later failure.
  console.info(`sarvam extract job ${jobId}`);

  return jobId;
}

type PaperJob =
  | { status: "waiting" }
  | { status: "failed" }
  /** isComplete is false when Sarvam couldn't read every page, so medicines may be missing. */
  | { status: "done"; reply: unknown; isComplete: boolean };

export async function checkPaperJob(jobId: string): Promise<PaperJob> {
  const { status } = readJob(await sendJobRequest(`/${jobId}/status`));

  if (status === "completed" || status === "partially_completed") {
    const reply = await sendJobRequest(`/${jobId}/results`);
    return { status: "done", reply, isComplete: status === "completed" };
  }

  if (status === "failed" || status === "rejected") {
    console.warn(`sarvam extract job ended as ${status}`);
    return { status: "failed" };
  }

  return { status: "waiting" };
}

function readJob(reply: unknown) {
  const job = jobSchema.safeParse(reply);

  if (!job.success) {
    console.warn("sarvam extract unusable job reply");
    throw new ApiError("ai_unavailable");
  }

  return job.data;
}

function sendJobRequest(path: string, request: RequestInit = {}) {
  return sendToSarvam(`${JOB_PATH}${path}`, request, {
    service: "extract",
    timeoutMilliseconds: 30_000,
    retryWaitMilliseconds: 2_000,
  });
}
