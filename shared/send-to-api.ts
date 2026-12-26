// Calls one of our own API routes from the browser. It never throws: a failure gives a code.

import { z } from "zod";

const errorSchema = z.object({ error: z.object({ code: z.string(), requestId: z.string() }) });

// Longer than the server can take with its own retries, so this only ends a lost connection.
const TIMEOUT_MILLISECONDS = 40_000;

type ApiResult<Data> = { data: Data } | { code: string; requestId: string | null };

/** Sends JSON, or a form when there is a recording to send. */
export async function sendToApi<Data>(
  path: string,
  body: object,
  schema: z.ZodType<Data>,
): Promise<ApiResult<Data>> {
  const request =
    body instanceof FormData
      ? { body }
      : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } };

  try {
    const response = await fetch(path, {
      method: "POST",
      ...request,
      signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
    });
    const reply: unknown = await response.json();

    return response.ok ? z.object({ data: schema }).parse(reply) : errorSchema.parse(reply).error;
  } catch {
    return { code: "not_reached", requestId: null };
  }
}
