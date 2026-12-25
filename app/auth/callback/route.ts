import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getWelcomePath } from "@/server/access/get-welcome-path";
import { findSafePath } from "@/server/access/page-access";
import type { NextRequest } from "next/server";

/** Google sends people back here, with a code that works once. */
export async function GET({ nextUrl }: NextRequest) {
  const code = nextUrl.searchParams.get("code");
  const next = nextUrl.searchParams.get("next");
  // Keeps where they were going, for when they try again.
  const failedPath = getWelcomePath({ problem: "sign-in", next });

  // Cancelling at Google comes back without a code.
  if (!code) {
    redirect(failedPath);
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  redirect(error ? failedPath : findSafePath(next));
}
