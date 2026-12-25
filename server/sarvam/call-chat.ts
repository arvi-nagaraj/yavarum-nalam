// The one place that sends a chat request to Sarvam: key, time limit, retries and typed errors.

import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";
import { ApiError } from "@/server/api-error";
import { getSarvamConnection } from "@/server/config";

const CHAT_PATH = "/v2/chat/completions";
const RETRY_WAIT_MILLISECONDS = 500;
const RETRY_OUTCOMES = [429, 502, 503, "timeout"];
const DEFAULTS = {
  effort: "low",
  timeoutMilliseconds: 8_000,
  // Reasoning counts towards this too, so a small limit could leave no room for the reply.
  maxTokens: 2_048,
};

const chatReplySchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().nullable() }),
        finish_reason: z.string().nullish(),
      }),
    )
    .min(1),
  usage: z.object({ completion_tokens: z.number() }).nullish(),
});

type ReplyForm = { name: string; schema: z.ZodType } & Partial<typeof DEFAULTS>;

/** Sarvam must fill in the given form, but the caller still checks the reply. */
export async function callChat(instructions: string, text: string, form: ReplyForm) {
  let result = await sendTimedRequest(instructions, text, form);

  if (RETRY_OUTCOMES.includes(result.outcome)) {
    await wait(RETRY_WAIT_MILLISECONDS);
    result = await sendTimedRequest(instructions, text, form);
  }

  if (result.outcome !== 200) {
    throw new ApiError("ai_unavailable");
  }

  return readContent(result.body);
}

async function sendTimedRequest(instructions: string, text: string, form: ReplyForm) {
  const startedAt = Date.now();
  const result = await sendRequest(instructions, text, form);
  console.info(`sarvam chat ${Date.now() - startedAt}ms ${result.outcome}`);

  return result;
}

/** An unusable reply gives "", which the caller treats as a bad answer. */
function readContent(body: unknown) {
  const reply = chatReplySchema.safeParse(body);
  const choice = reply.data?.choices[0];
  const tokens = reply.data?.usage?.completion_tokens;
  // "length" here means the reply was cut off.
  console.info(`sarvam chat finished: ${choice?.finish_reason}, ${tokens} tokens`);

  if (!choice?.message.content) {
    console.warn(`sarvam chat unusable reply, finish_reason: ${choice?.finish_reason ?? "none"}`);
  }

  return choice?.message.content ?? "";
}

async function sendRequest(instructions: string, text: string, form: ReplyForm) {
  const { url, apiKey } = getSarvamConnection();
  const { effort, timeoutMilliseconds, maxTokens } = { ...DEFAULTS, ...form };

  try {
    const response = await fetch(`${url}${CHAT_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-subscription-key": apiKey },
      body: JSON.stringify({
        model: "sarvam-105b",
        temperature: 0,
        reasoning_effort: effort,
        max_tokens: maxTokens,
        response_format: {
          type: "json_schema",
          json_schema: { name: form.name, strict: true, schema: z.toJSONSchema(form.schema) },
        },
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMilliseconds),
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
