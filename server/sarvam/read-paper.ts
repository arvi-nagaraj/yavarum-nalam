// Sends one photo or PDF to Sarvam Document AI, waits for it, and returns the untouched reply.

import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import { ApiError } from "@/server/api-error";
import { getSarvamConnection } from "@/server/config";
import { PAPER_FIELDS, PAPER_INSTRUCTIONS } from "@/server/sarvam/paper-fields";

const JOB_PATH = "/doc-ai/v1/job";
const REQUEST_TIMEOUT_MILLISECONDS = 30_000;
const JOB_TIMEOUT_MILLISECONDS = 120_000;
const CHECK_EVERY_MILLISECONDS = 2_000;
const RETRY_WAIT_MILLISECONDS = 2_000;
const RETRY_OUTCOMES = [429, 502, 503, "failed"];

const jobSchema = z.object({ job_id: z.string(), status: z.string() });

export async function readPaper(paper: Blob, fileName: string) {
  const jobId = await submitPaper(paper, fileName);
  // The job is already paid for, so its ID must survive a later failure.
  console.info(`sarvam extract job ${jobId}`);

  await waitForJob(jobId);

  return sendWithOneRetry(`${JOB_PATH}/${jobId}/results`, {});
}

async function submitPaper(paper: Blob, fileName: string) {
  const form = new FormData();
  form.set("file", paper, fileName);
  form.set("schema", JSON.stringify(PAPER_FIELDS));
  form.set("instructions", PAPER_INSTRUCTIONS);
  form.set("language", "en-IN");
  form.set("mode", "basic");

  // The same key on a retry returns the first job, so one paper is never paid for twice.
  const reply = await sendWithOneRetry(`${JOB_PATH}/extract`, {
    method: "POST",
    headers: { "Idempotency-Key": randomUUID() },
    body: form,
  });

  return readJob(reply).job_id;
}

async function waitForJob(jobId: string) {
  const deadline = Date.now() + JOB_TIMEOUT_MILLISECONDS;

  while (Date.now() < deadline) {
    const { status } = readJob(await sendWithOneRetry(`${JOB_PATH}/${jobId}/status`, {}));

    if (status === "completed" || status === "partially_completed") {
      return;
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

async function sendWithOneRetry(path: string, request: RequestInit): Promise<unknown> {
  let result = await sendRequest(path, request);

  if (RETRY_OUTCOMES.includes(result.outcome)) {
    await wait(RETRY_WAIT_MILLISECONDS);
    result = await sendRequest(path, request);
  }

  if (typeof result.outcome !== "number" || result.outcome >= 300) {
    throw new ApiError("ai_unavailable");
  }

  return result.body;
}

async function sendRequest(path: string, request: RequestInit) {
  const { url, apiKey } = getSarvamConnection();
  const startedAt = Date.now();
  let outcome: number | string = "failed";
  let body: unknown = null;

  try {
    const response = await fetch(`${url}${path}`, {
      ...request,
      headers: { ...request.headers, "api-subscription-key": apiKey },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
    });
    body = response.ok ? await response.json() : null;
    outcome = response.status;
  } catch (error) {
    console.warn(`sarvam extract ${error instanceof Error ? error.name : "unknown error"}`);
  }

  console.info(`sarvam extract ${Date.now() - startedAt}ms ${outcome}`);

  return { outcome, body };
}
