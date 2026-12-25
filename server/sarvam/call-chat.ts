// The one place that sends a chat request to Sarvam: key, time limit, retries and typed errors.

import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import { ApiError } from "@/server/api-error";
import { getSarvamApiKey } from "@/server/config";

const CHAT_URL = "https://api.sarvam.ai/v2/chat/completions";
const TIMEOUT_MILLISECONDS = 8_000;
const RETRY_WAIT_MILLISECONDS = 500;
const BUSY_STATUSES = [429, 502, 503];
const MAX_BUSY_RETRIES = 2;
const MAX_TIMEOUT_RETRIES = 1;

const chatReplySchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().nullable() }),
        finish_reason: z.string().nullish(),
      }),
    )
    .min(1),
});

export async function callChat(instructions: string, text: string) {
  const apiKey = getSarvamApiKey();
  let busyRetries = 0;
  let timeoutRetries = 0;

  while (true) {
    const startedAt = Date.now();
    const result = await sendRequest(apiKey, instructions, text);
    console.info(`sarvam chat ${Date.now() - startedAt}ms ${result.outcome}`);

    if (result.outcome === 200) {
      return readContent(result.body);
    }

    if (result.outcome === "timeout" && timeoutRetries < MAX_TIMEOUT_RETRIES) {
      timeoutRetries += 1;
      continue;
    }

    const isBusy = typeof result.outcome === "number" && BUSY_STATUSES.includes(result.outcome);

    if (!isBusy || busyRetries >= MAX_BUSY_RETRIES) {
      throw new ApiError("ai_unavailable");
    }

    busyRetries += 1;
    await wait(RETRY_WAIT_MILLISECONDS * busyRetries);
  }
}

/** An unusable reply gives "", which the caller treats as a bad answer. */
function readContent(body: unknown) {
  const reply = chatReplySchema.safeParse(body);
  const choice = reply.data?.choices[0];

  if (!choice?.message.content) {
    console.warn(`sarvam chat unusable reply, finish_reason: ${choice?.finish_reason ?? "none"}`);
  }

  return choice?.message.content ?? "";
}

async function sendRequest(apiKey: string, instructions: string, text: string) {
  try {
    const response = await fetch(CHAT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-subscription-key": apiKey },
      body: JSON.stringify({
        model: "sarvam-105b",
        temperature: 0,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
    });

    return { outcome: response.status, body: response.ok ? await response.json() : null };
  } catch (error) {
    return { outcome: nameFailure(error), body: null };
  }
}

function nameFailure(error: unknown) {
  if (error instanceof SyntaxError) {
    return "bad_body";
  }

  return error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network_error";
}
