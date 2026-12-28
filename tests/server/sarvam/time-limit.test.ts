import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sendToSarvam } from "@/server/sarvam/send-request";
import { limitTime } from "@/server/sarvam/time-limit";

const settings = { service: "chat", timeoutMilliseconds: 8_000, retryWaitMilliseconds: 0 };
const send = () => sendToSarvam("/v2/chat/completions", { method: "POST" }, settings);

beforeEach(() => {
  vi.stubEnv("SARVAM_MODE", "fake");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 503 })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("tries twice when there is time", async () => {
  await expect(limitTime(30_000, send)).rejects.toThrow("ai_unavailable");
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("doesn't try again near the end, or start when the time is over", async () => {
  vi.mocked(fetch).mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return new Response(null, { status: 503 });
  });
  await expect(limitTime(1_100, send)).rejects.toThrow("ai_unavailable");
  await expect(limitTime(500, send)).rejects.toThrow("ai_unavailable");

  expect(fetch).toHaveBeenCalledTimes(1);
});

it("lets an inner limit shorten the time, never lengthen it", async () => {
  await expect(limitTime(500, () => limitTime(30_000, send))).rejects.toThrow("ai_unavailable");
  expect(fetch).not.toHaveBeenCalled();
});
