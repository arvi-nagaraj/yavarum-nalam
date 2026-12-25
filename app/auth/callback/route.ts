import { redirect } from "next/navigation";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { findSafePath } from "@/server/access/page-access";
import { SIGN_IN_FAILED_PATH } from "@/server/access/sign-in-settings";
import type { NextRequest } from "next/server";

/** Google sends people back here, with a code that works once. */
export async function GET({ nextUrl }: NextRequest) {
  const code = nextUrl.searchParams.get("code");

  // Cancelling at Google comes back without a code.
  if (!code) {
    redirect(SIGN_IN_FAILED_PATH);
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  redirect(error ? SIGN_IN_FAILED_PATH : findSafePath(nextUrl.searchParams.get("next")));
}
