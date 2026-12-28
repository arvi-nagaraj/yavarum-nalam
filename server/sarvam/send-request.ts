// The one place that calls Sarvam: adds the key, a time limit, one retry and a line in the log.

import { setTimeout as wait } from "node:timers/promises";
import { ApiError } from "@/server/api-error";
import { getSarvamConnection } from "@/server/config";
import { getTimeLeft } from "@/server/sarvam/time-limit";

// Never 402, which means the credits are used up.
const RETRY_OUTCOMES = [429, 502, 503, "timeout", "network_error"];
// Sarvam rarely answers faster, so a call with less time left would only waste it.
const SHORTEST_TRY_MILLISECONDS = 1_000;

type SendSettings = {
  /** Names the service in the log. */
  service: string;
  timeoutMilliseconds: number;
  retryWaitMilliseconds: number;
  /** False when we have something else to show, and waiting longer would be worse. */
  canRetry?: boolean;
};

export async function sendToSarvam(path: string, request: RequestInit, settings: SendSettings) {
  if (getTimeLeft() < SHORTEST_TRY_MILLISECONDS) {
    console.warn(`sarvam ${settings.service} not asked: no time left`);
    throw new ApiError("ai_unavailable");
  }

  let result = await sendOnce(path, request, settings);
  const canTryAgain =
    settings.canRetry !== false &&
    getTimeLeft() > settings.retryWaitMilliseconds + SHORTEST_TRY_MILLISECONDS;

  if (canTryAgain && RETRY_OUTCOMES.includes(result.outcome)) {
    await wait(settings.retryWaitMilliseconds);
    result = await sendOnce(path, request, settings);
  }

  if (!result.isOk) {
    throw new ApiError("ai_unavailable");
  }

  return result.body;
}

async function sendOnce(
  path: string,
  request: RequestInit,
  { service, timeoutMilliseconds }: SendSettings,
) {
  const { url, apiKey } = getSarvamConnection();
  const headers = new Headers(request.headers);
  headers.set("api-subscription-key", apiKey);

  const startedAt = Date.now();
  const result = await readResponse(
    fetch(`${url}${path}`, {
      ...request,
      headers,
      signal: AbortSignal.timeout(Math.min(timeoutMilliseconds, getTimeLeft())),
    }),
  );
  console.info(`sarvam ${service} ${Date.now() - startedAt}ms ${result.outcome}`);

  return result;
}

async function readResponse(sentRequest: Promise<Response>) {
  try {
    const response = await sentRequest;
    const body: unknown = response.ok ? await response.json() : null;

    return { isOk: response.ok, outcome: response.status, body };
  } catch (error) {
    return { isOk: false, outcome: nameFailure(error), body: null };
  }
}

function nameFailure(error: unknown) {
  if (error instanceof SyntaxError) {
    return "bad_body";
  }

  return error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network_error";
}
