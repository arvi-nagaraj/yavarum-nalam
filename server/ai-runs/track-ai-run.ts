// Wraps every use of Sarvam: checks today's limit first, then notes how it went.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { callFunction } from "@/server/db/call-function";

type AiRun = { pipeline: "voice" | "family" | "ask" | "home" | "speech"; model: string };

export async function trackAiRun<Result>(run: AiRun, work: () => Promise<Result>) {
  const supabase = await createServerSupabase();
  const runId = z.string().parse(await callFunction(supabase, "start_ai_run", run));
  const startedAt = Date.now();

  const finish = async (errorCode: string | null) => {
    const parameters = {
      run_id: runId,
      milliseconds: Date.now() - startedAt,
      error_code: errorCode,
    };

    // The person must still get their result when only this note could not be saved.
    await callFunction(supabase, "finish_ai_run", parameters).catch(() => {});
  };

  try {
    const result = await work();
    await finish(null);

    return result;
  } catch (error) {
    await finish(error instanceof ApiError ? error.code : "server_error");
    throw error;
  }
}
