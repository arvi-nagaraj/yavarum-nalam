import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { callChat } from "@/server/sarvam/call-chat";

const FORM = { name: "test", schema: z.object({}) };
const sendFetch = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("SARVAM_API_KEY", "made-up-key");
  vi.stubGlobal("fetch", sendFetch);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  sendFetch.mockReset();
});

it.each([502, 503])("tries again after a %i", async (status) => {
  sendFetch.mockResolvedValueOnce(new Response(null, { status }));
  sendFetch.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "{}" } }] }));

  expect(await callChat("instructions", "text", FORM)).toBe("{}");
  expect(sendFetch).toHaveBeenCalledTimes(2);
});

it("does not try again when the credits are used up", async () => {
  sendFetch.mockResolvedValue(new Response(null, { status: 402 }));

  await expect(callChat("instructions", "text", FORM)).rejects.toThrow("ai_unavailable");
  expect(sendFetch).toHaveBeenCalledTimes(1);
});

it("tries again only once", async () => {
  sendFetch.mockResolvedValue(new Response(null, { status: 503 }));

  await expect(callChat("instructions", "text", FORM)).rejects.toThrow("ai_unavailable");
  expect(sendFetch).toHaveBeenCalledTimes(2);
});
