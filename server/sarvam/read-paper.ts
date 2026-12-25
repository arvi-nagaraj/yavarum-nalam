// Sends one photo or PDF to Sarvam Document AI, waits for it, and returns the untouched reply.
// isComplete is false when Sarvam could not read every page, so medicines may be missing.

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

export async function readPaper(paper: Blob, fileName: string) {
  const jobId = await submitPaper(paper, fileName);
  // The job is already paid for, so its ID must survive a later failure.
  console.info(`sarvam extract job ${jobId}`);

  const status = await waitForJob(jobId);
  const reply = await sendJobRequest(`/${jobId}/results`);

  return { reply, isComplete: status === "completed" };
}

async function submitPaper(paper: Blob, fileName: string) {
  const form = new FormData();
  form.set("file", paper, fileName);
  form.set("schema", JSON.stringify(PAPER_FIELDS));
  form.set("instructions", PAPER_INSTRUCTIONS);
  form.set("language", "en-IN");
  form.set("mode", "basic");

  // The same key on a retry returns the first job, so one paper is never paid for twice.
  const reply = await sendJobRequest("/extract", {
    method: "POST",
    headers: { "Idempotency-Key": randomUUID() },
    body: form,
  });

  return readJob(reply).job_id;
}

async function waitForJob(jobId: string) {
  const deadline = Date.now() + JOB_TIMEOUT_MILLISECONDS;

  while (Date.now() < deadline) {
    const { status } = readJob(await sendJobRequest(`/${jobId}/status`));

    if (status === "completed" || status === "partially_completed") {
      return status;
    }

    if (status === "failed" || status === "rejected") {
      console.warn(`sarvam extract job ended as ${status}`);
      throw new ApiError("ai_unavailable");
    }

    await wait(CHECK_EVERY_MILLISECONDS);
  }

  console.warn("sarvam extract job took too long");
  throw new ApiError("ai_unavailable");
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
