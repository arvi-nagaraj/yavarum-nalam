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

/** Adds one person by typing, ending at Home. */
export async function addByTyping(page: Page, name: string, relation: string) {
  await page.getByRole("button", { name: voice.typeInstead }).click();
  await fillPerson(page, name, relation);
}

/** From the list to check, which is where adding one more person starts. */
export async function fillPerson(page: Page, name: string, relation: string) {
  await page.getByLabel(setup.personName).fill(name);
  await page.getByLabel(setup.relation).selectOption(relation);
  await page.getByLabel(setup.agree).check();
  await page.getByRole("button", { name: setup.saveOne }).click();
  await expect(page).toHaveURL("/home");
}
