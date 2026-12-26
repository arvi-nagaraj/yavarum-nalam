import { expect, type Page } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";

/** Signs in through the real screens, with the stand-in for Supabase. */
export async function signInAsPriya(page: Page, startAt = "/welcome") {
  await page.goto(startAt);
  await page.getByRole("button", { name: phrases.signIn.continueWithGoogle }).click();
  await expect.poll(() => new URL(page.url()).pathname).not.toBe("/welcome");
}
