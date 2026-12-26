import { expect, type Page } from "@playwright/test";
import { phrases } from "@/shared/phrases/en";
import { signInAsPriya } from "@/tests/pages/sign-in-as-priya";

const { setup, voice } = phrases;

/** Signs in and starts a family, ending at the microphone. */
export async function startFamily(page: Page) {
  await signInAsPriya(page);
  await page.getByRole("button", { name: setup.start }).click();
  await expect(page.getByRole("heading", { name: setup.talkTitle })).toBeVisible();
}

/** Adds one person by typing, ending at the family page. */
export async function addByTyping(page: Page, name: string, relation: string) {
  await page.getByRole("button", { name: voice.typeInstead }).click();
  await page.getByLabel(setup.personName).fill(name);
  await page.getByLabel(setup.relation).selectOption(relation);
  await page.getByLabel(setup.agree).check();
  await page.getByRole("button", { name: setup.saveOne }).click();
  await expect(page).toHaveURL("/family");
}
