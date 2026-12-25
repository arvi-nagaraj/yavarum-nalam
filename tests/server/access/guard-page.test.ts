import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { expect, test, vi } from "vitest";
import { createSupabaseWithCookies } from "@/server/access/create-server-supabase";
import { guardPage } from "@/server/access/guard-page";

vi.mock("@/server/access/create-server-supabase", () => ({ createSupabaseWithCookies: vi.fn() }));

test("says so when Supabase can't be reached, and keeps the page they wanted", async () => {
  const error = new AuthRetryableFetchError("down", 503);
  vi.mocked(createSupabaseWithCookies).mockReturnValue({
    auth: { getClaims: async () => ({ data: null, error }) },
  } as never);

  const response = await guardPage(new NextRequest("http://localhost/family"));

  expect(response.headers.get("location")).toBe(
    "http://localhost/welcome?problem=connection&next=%2Ffamily",
  );
});
