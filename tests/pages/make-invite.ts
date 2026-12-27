import type { Page } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";

const { family } = phrases;

/** Invites someone from the Family page, and gives back the link that "Copy link" copied. */
export async function makeInvite(page: Page, name: string) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  // A real share menu would cover the page.
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await page.goto("/home");
  await page.getByRole("button", { name: `${family.invite}, ${name}` }).click();
  await page.getByRole("button", { name: family.copied }).waitFor();

  return page.evaluate(() => navigator.clipboard.readText());
}
