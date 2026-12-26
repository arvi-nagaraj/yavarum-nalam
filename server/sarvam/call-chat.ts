// Asks Sarvam 105B to fill in a form, and gives back its raw text.

import { z } from "zod";
import { sendToSarvam } from "@/server/sarvam/send-request";

const DEFAULTS = {
  effort: "low",
  timeoutMilliseconds: 8_000,
  // Reasoning counts towards this too, so a small limit could leave no room for the reply.
  maxTokens: 2_048,
  canRetry: true,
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
  const { effort, timeoutMilliseconds, maxTokens, canRetry } = { ...DEFAULTS, ...form };
  const request = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  };

  return readContent(
    await sendToSarvam("/v2/chat/completions", request, {
      service: "chat",
      timeoutMilliseconds,
      retryWaitMilliseconds: 500,
      canRetry,
    }),
  );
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
