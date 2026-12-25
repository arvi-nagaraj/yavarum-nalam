import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ask/route";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function postQuestion(body: unknown) {
  return POST(
    new Request("http://localhost/api/ask", { method: "POST", body: JSON.stringify(body) }),
  );
}

describe("POST /api/ask", () => {
  it("refuses to run in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await postQuestion({ question: "What does Paati take?" });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: { code: "not_available", requestId: expect.any(String) },
    });
  });

  it("rejects a wrong shape", async () => {
    expect((await postQuestion({ question: "" })).status).toBe(400);
  });

  it("names a missing key in the log only", async () => {
    vi.stubEnv("SARVAM_MODE", "real");
    vi.stubEnv("SARVAM_API_KEY", "");
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await postQuestion({ question: "What does Paati take?" });

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("SARVAM");
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("SARVAM_API_KEY"));
  });
});
