import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { answerQuestion } from "@/server/ask/answer-question";
import { POST } from "@/app/api/ask/route";

vi.mock("@/server/ask/answer-question");

afterEach(() => {
  vi.restoreAllMocks();
});

function postQuestion(body: unknown) {
  return POST(
    new Request("http://localhost/api/ask", { method: "POST", body: JSON.stringify(body) }),
  );
}

describe("POST /api/ask", () => {
  it("rejects a wrong shape", async () => {
    expect((await postQuestion({ question: "" })).status).toBe(400);
  });

  it("needs a family, and hides why something failed", async () => {
    vi.mocked(answerQuestion).mockRejectedValueOnce(new ApiError("no_family"));
    const refused = await postQuestion({ question: "What does Paati take?" });
    expect(refused.status).toBe(new ApiError("no_family").status);

    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(answerQuestion).mockRejectedValueOnce(new Error("Missing setting: SARVAM_API_KEY"));
    const failed = await postQuestion({ question: "What does Paati take?" });
    expect(failed.status).toBe(500);
    expect(await failed.text()).not.toContain("SARVAM");
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("SARVAM_API_KEY"));
  });
});
